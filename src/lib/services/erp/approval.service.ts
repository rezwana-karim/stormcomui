/**
 * ApprovalService - Maker-Checker approval workflows
 * Implements approval patterns for critical ERP operations
 * 
 * @module ApprovalService
 */

import { ErpBaseService } from './erp-base.service';
import type { ErpApprovalType, Prisma, ErpApprovalRequest } from '@prisma/client';

/**
 * Approval request creation parameters
 */
export interface CreateApprovalRequestParams {
  organizationId: string;
  entityType: string;
  entityId: string;
  approvalType: ErpApprovalType;
  requestedBy: string;
  requiredApprovers?: string; // JSON string
  requestData?: Record<string, unknown>;
  notes?: string;
}

/**
 * Approval action parameters
 */
export interface ApprovalActionParams {
  requestId: string;
  userId: string;
  notes?: string;
}

/**
 * Rejection parameters
 */
export interface RejectRequestParams extends ApprovalActionParams {
  reason: string;
}

/**
 * ApprovalService manages maker-checker workflows
 * Ensures critical operations require authorization
 */
export class ApprovalService extends ErpBaseService {
  private static instance: ApprovalService;

  private constructor() {
    super('ApprovalService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): ApprovalService {
    if (!ApprovalService.instance) {
      ApprovalService.instance = new ApprovalService();
    }
    return ApprovalService.instance;
  }

  /**
   * Create an approval request
   */
  async createApprovalRequest(data: CreateApprovalRequestParams) {
    return this.executeWithErrorHandling('createApprovalRequest', async () => {
      this.validateRequired(data, [
        'organizationId',
        'entityType',
        'entityId',
        'approvalType',
        'requestedBy',
      ], 'Approval request');

      const requiredApproversJson = data.requiredApprovers || JSON.stringify([]);

      const request = await this.prisma.erpApprovalRequest.create({
        data: {
          organizationId: data.organizationId,
          entityType: data.entityType,
          entityId: data.entityId,
          approvalType: data.approvalType,
          requestedBy: data.requestedBy,
          requiredApprovers: requiredApproversJson,
          status: 'PENDING',
        },
      });

      this.logger.info('Approval request created', {
        requestId: request.id,
        approvalType: data.approvalType,
      });

      return request;
    });
  }

  /**
   * Approve an approval request
   */
  async approveRequest(data: ApprovalActionParams) {
    return this.executeWithTransaction(
      'approveRequest',
      async (tx) => {
        const { requestId, userId } = data;

        const request = await tx.erpApprovalRequest.findUnique({
          where: { id: requestId },
        });

        if (!request) {
          throw new Error(`Approval request not found: ${requestId}`);
        }

        if (request.status !== 'PENDING') {
          throw new Error(`Approval request is not pending (status: ${request.status})`);
        }

        if (request.requestedBy === userId) {
          throw new Error('Requester cannot approve their own request');
        }

        // Parse required approvers
        const requiredApprovers: string[] = request.requiredApprovers 
          ? JSON.parse(request.requiredApprovers) 
          : [];
        
        if (requiredApprovers.length > 0 && !requiredApprovers.includes(userId)) {
          throw new Error(`User ${userId} is not authorized to approve this request`);
        }

        const approved = await tx.erpApprovalRequest.update({
          where: { id: requestId },
          data: {
            status: 'APPROVED',
            approvedBy: userId,
            approvedAt: new Date(),
          },
        });

        // Execute approval-specific logic
        await this.executeApprovalAction(tx, approved);

        this.logger.info('Approval request approved', { requestId });

        return approved;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  /**
   * Reject an approval request
   */
  async rejectRequest(data: RejectRequestParams) {
    return this.executeWithErrorHandling('rejectRequest', async () => {
      const { requestId, userId, reason } = data;

      const request = await this.prisma.erpApprovalRequest.findUnique({
        where: { id: requestId },
      });

      if (!request) {
        throw new Error(`Approval request not found: ${requestId}`);
      }

      if (request.status !== 'PENDING') {
        throw new Error(`Approval request is not pending`);
      }

      const rejected = await this.prisma.erpApprovalRequest.update({
        where: { id: requestId },
        data: {
          status: 'REJECTED',
          rejectedBy: userId,
          rejectedAt: new Date(),
          rejectionReason: reason,
        },
      });

      this.logger.info('Approval request rejected', { requestId, reason });

      return rejected;
    });
  }

  /**
   * Get pending approval requests
   */
  async getPendingRequests(organizationId: string, _userId?: string) {
    return this.executeWithErrorHandling('getPendingRequests', async () => {
      return await this.prisma.erpApprovalRequest.findMany({
        where: {
          organizationId,
          status: 'PENDING',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  }

  /**
   * Execute approval-specific actions
   */
  private async executeApprovalAction(tx: Prisma.TransactionClient, request: ErpApprovalRequest): Promise<void> {
    switch (request.approvalType) {
      case 'LOT_RELEASE':
        await tx.erpLot.update({
          where: { id: request.entityId },
          data: {
            status: 'RELEASED',
            qaApprovedBy: request.approvedBy,
            qaApprovedAt: request.approvedAt,
          },
        });
        break;

      case 'ADJUSTMENT':
        // Approve inventory adjustment if that model exists
        break;

      case 'PAYMENT':
        // Approve payment if that model exists
        break;

      case 'JOURNAL_POST':
        await tx.erpGLJournal.update({
          where: { id: request.entityId },
          data: {
            status: 'POSTED',
          },
        });
        break;

      default:
        this.logger.warn('Unknown approval type', {
          approvalType: request.approvalType,
        });
    }
  }

  /**
   * Get approval history
   */
  async getApprovalHistory(entityType: string, entityId: string) {
    return this.executeWithErrorHandling('getApprovalHistory', async () => {
      return await this.prisma.erpApprovalRequest.findMany({
        where: {
          entityType,
          entityId,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  }
}
