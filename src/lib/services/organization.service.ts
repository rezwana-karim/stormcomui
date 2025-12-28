/**
 * Organization Management Service
 * Handles organization CRUD, membership management, and multi-tenant operations
 */

import { prisma } from '@/lib/prisma';
import { Role, Prisma } from '@prisma/client';
import { z } from 'zod';
import { createSlug, ensureUniqueSlug } from '@/lib/multi-tenancy';

// ============================================================================
// SCHEMAS
// ============================================================================

export const CreateOrganizationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens').optional(),
  image: z.string().url().optional(),
});

export type CreateOrganizationInput = z.infer<typeof CreateOrganizationSchema>;

export const UpdateOrganizationSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  image: z.string().url().nullable().optional(),
});

export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationSchema>;

export const UpdateMemberRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']), // Cannot set OWNER via API
});

export type UpdateMemberRoleInput = z.infer<typeof UpdateMemberRoleSchema>;

// ============================================================================
// ORGANIZATION SERVICE
// ============================================================================

export class OrganizationService {
  private static instance: OrganizationService;

  private constructor() {}

  static getInstance(): OrganizationService {
    if (!OrganizationService.instance) {
      OrganizationService.instance = new OrganizationService();
    }
    return OrganizationService.instance;
  }

  /**
   * Get organization by slug with optional membership details
   */
  async getBySlug(slug: string, userId?: string) {
    const organization = await prisma.organization.findUnique({
      where: { slug },
      include: {
        _count: {
          select: {
            memberships: true,
            projects: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        memberships: userId ? {
          where: { userId },
          select: { role: true },
        } : false,
      },
    });

    if (!organization) {
      return null;
    }

    return organization;
  }

  /**
   * Get organization by ID
   */
  async getById(id: string, userId?: string) {
    const organization = await prisma.organization.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            memberships: true,
            projects: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        memberships: userId ? {
          where: { userId },
          select: { role: true },
        } : false,
      },
    });

    return organization;
  }

  /**
   * List all organizations for a user
   */
  async listUserOrganizations(userId: string) {
    const organizations = await prisma.organization.findMany({
      where: {
        memberships: {
          some: { userId },
        },
      },
      include: {
        _count: {
          select: { memberships: true },
        },
        memberships: {
          where: { userId },
          select: { role: true },
        },
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return organizations;
  }

  /**
   * Create a new organization
   */
  async create(input: CreateOrganizationInput, userId: string) {
    const baseSlug = input.slug || createSlug(input.name);
    const slug = await ensureUniqueSlug(baseSlug);

    const organization = await prisma.organization.create({
      data: {
        name: input.name,
        slug,
        image: input.image,
        memberships: {
          create: {
            userId,
            role: Role.OWNER,
          },
        },
      },
      include: {
        memberships: {
          where: { userId },
          select: { role: true },
        },
      },
    });

    return organization;
  }

  /**
   * Update organization details
   */
  async update(organizationId: string, input: UpdateOrganizationInput, userId: string) {
    // Verify user has permission to update (OWNER or ADMIN)
    const membership = await this.getUserMembership(organizationId, userId);
    
    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      throw new Error('You do not have permission to update this organization');
    }

    const organization = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.image !== undefined && { image: input.image }),
      },
      include: {
        _count: {
          select: { memberships: true },
        },
      },
    });

    return organization;
  }

  /**
   * Delete organization (OWNER only)
   */
  async delete(organizationId: string, userId: string) {
    // Verify user is the OWNER
    const membership = await this.getUserMembership(organizationId, userId);
    
    if (!membership || membership.role !== Role.OWNER) {
      throw new Error('Only the organization owner can delete it');
    }

    // Check if organization has a store with data
    const store = await prisma.store.findUnique({
      where: { organizationId },
      include: {
        _count: {
          select: { products: true, orders: true },
        },
      },
    });

    if (store && (store._count.products > 0 || store._count.orders > 0)) {
      throw new Error('Cannot delete organization with active store data. Please delete the store first.');
    }

    // Delete organization (cascades to memberships and projects)
    await prisma.organization.delete({
      where: { id: organizationId },
    });

    return { success: true };
  }

  // ============================================================================
  // MEMBERSHIP OPERATIONS
  // ============================================================================

  /**
   * List all members of an organization
   */
  async listMembers(organizationId: string, options?: {
    page?: number;
    limit?: number;
    role?: Role;
    search?: string;
  }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.MembershipWhereInput = {
      organizationId,
      ...(options?.role && { role: options.role }),
      ...(options?.search && {
        user: {
          OR: [
            { name: { contains: options.search, mode: 'insensitive' } },
            { email: { contains: options.search, mode: 'insensitive' } },
          ],
        },
      }),
    };

    const [members, total] = await Promise.all([
      prisma.membership.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              createdAt: true,
            },
          },
        },
        orderBy: [
          { role: 'asc' }, // OWNER first
          { createdAt: 'asc' },
        ],
        skip,
        take: limit,
      }),
      prisma.membership.count({ where }),
    ]);

    return {
      members,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get a specific member by ID
   */
  async getMember(organizationId: string, membershipId: string) {
    const membership = await prisma.membership.findFirst({
      where: {
        id: membershipId,
        organizationId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            createdAt: true,
          },
        },
      },
    });

    return membership;
  }

  /**
   * Update a member's role
   */
  async updateMemberRole(
    organizationId: string, 
    membershipId: string, 
    newRole: Role, 
    actorUserId: string
  ) {
    // Verify actor has permission (OWNER or ADMIN)
    const actorMembership = await this.getUserMembership(organizationId, actorUserId);
    
    if (!actorMembership || !['OWNER', 'ADMIN'].includes(actorMembership.role)) {
      throw new Error('You do not have permission to update member roles');
    }

    // Get the target membership
    const targetMembership = await prisma.membership.findFirst({
      where: { id: membershipId, organizationId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!targetMembership) {
      throw new Error('Member not found');
    }

    // Cannot change OWNER role (must use transfer ownership)
    if (targetMembership.role === Role.OWNER) {
      throw new Error('Cannot change the owner\'s role. Use transfer ownership instead.');
    }

    // Only OWNER can promote to ADMIN
    if (newRole === Role.ADMIN && actorMembership.role !== Role.OWNER) {
      throw new Error('Only the organization owner can promote members to admin');
    }

    // Cannot set role to OWNER (must use transfer ownership)
    if (newRole === Role.OWNER) {
      throw new Error('Cannot set role to OWNER. Use transfer ownership instead.');
    }

    const updated = await prisma.membership.update({
      where: { id: membershipId },
      data: { role: newRole },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Remove a member from the organization
   */
  async removeMember(organizationId: string, membershipId: string, actorUserId: string) {
    // Verify actor has permission (OWNER or ADMIN)
    const actorMembership = await this.getUserMembership(organizationId, actorUserId);
    
    if (!actorMembership || !['OWNER', 'ADMIN'].includes(actorMembership.role)) {
      throw new Error('You do not have permission to remove members');
    }

    // Get the target membership
    const targetMembership = await prisma.membership.findFirst({
      where: { id: membershipId, organizationId },
    });

    if (!targetMembership) {
      throw new Error('Member not found');
    }

    // Cannot remove the OWNER
    if (targetMembership.role === Role.OWNER) {
      throw new Error('Cannot remove the organization owner. Transfer ownership first.');
    }

    // ADMIN cannot remove other ADMINs (only OWNER can)
    if (targetMembership.role === Role.ADMIN && actorMembership.role !== Role.OWNER) {
      throw new Error('Only the organization owner can remove admins');
    }

    // Cannot remove yourself (use leave organization)
    if (targetMembership.userId === actorUserId) {
      throw new Error('Cannot remove yourself. Use leave organization instead.');
    }

    await prisma.membership.delete({
      where: { id: membershipId },
    });

    return { success: true };
  }

  /**
   * Leave an organization (self-removal)
   */
  async leaveOrganization(organizationId: string, userId: string) {
    const membership = await this.getUserMembership(organizationId, userId);

    if (!membership) {
      throw new Error('You are not a member of this organization');
    }

    // OWNER cannot leave without transferring ownership
    if (membership.role === Role.OWNER) {
      throw new Error('Organization owners cannot leave. Transfer ownership first.');
    }

    await prisma.membership.delete({
      where: {
        userId_organizationId: {
          userId,
          organizationId,
        },
      },
    });

    return { success: true };
  }

  /**
   * Transfer ownership to another member
   */
  async transferOwnership(organizationId: string, newOwnerId: string, currentOwnerId: string) {
    // Verify current user is the OWNER
    const currentOwnerMembership = await this.getUserMembership(organizationId, currentOwnerId);
    
    if (!currentOwnerMembership || currentOwnerMembership.role !== Role.OWNER) {
      throw new Error('Only the current owner can transfer ownership');
    }

    // Verify new owner is a member
    const newOwnerMembership = await prisma.membership.findFirst({
      where: {
        userId: newOwnerId,
        organizationId,
      },
    });

    if (!newOwnerMembership) {
      throw new Error('New owner must be an existing member of the organization');
    }

    // Transfer ownership in a transaction
    await prisma.$transaction([
      // Demote current owner to ADMIN
      prisma.membership.update({
        where: {
          userId_organizationId: {
            userId: currentOwnerId,
            organizationId,
          },
        },
        data: { role: Role.ADMIN },
      }),
      // Promote new owner
      prisma.membership.update({
        where: {
          userId_organizationId: {
            userId: newOwnerId,
            organizationId,
          },
        },
        data: { role: Role.OWNER },
      }),
    ]);

    return { success: true };
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Get user's membership in an organization
   */
  async getUserMembership(organizationId: string, userId: string) {
    return prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId,
        },
      },
    });
  }

  /**
   * Check if user is a member of the organization
   */
  async isMember(organizationId: string, userId: string): Promise<boolean> {
    const membership = await this.getUserMembership(organizationId, userId);
    return membership !== null;
  }

  /**
   * Check if user is OWNER or ADMIN
   */
  async isAdminOrOwner(organizationId: string, userId: string): Promise<boolean> {
    const membership = await this.getUserMembership(organizationId, userId);
    return membership !== null && ['OWNER', 'ADMIN'].includes(membership.role);
  }

  /**
   * Check if user is the OWNER
   */
  async isOwner(organizationId: string, userId: string): Promise<boolean> {
    const membership = await this.getUserMembership(organizationId, userId);
    return membership !== null && membership.role === Role.OWNER;
  }
}

// Export singleton instance
export const organizationService = OrganizationService.getInstance();
