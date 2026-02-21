import { NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { apiHandler } from '@/lib/api-middleware'
import prisma from '@/lib/prisma'
import { createTrialSubscription } from '@/lib/subscription/billing-service'

const SignupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  businessName: z.string().max(100).optional(),
  businessDescription: z.string().max(500).optional(),
  businessCategory: z.string().max(50).optional(),
  phoneNumber: z.string().min(7, 'Phone number must be at least 7 digits').max(20, 'Phone number must be at most 20 characters'),
})

export const POST = apiHandler({ skipAuth: true }, async (request: Request) => {
  try {
    const body = await request.json()
    // Only log in development to avoid PII in production logs
    if (process.env.NODE_ENV === 'development') {
      console.log('[SIGNUP] Received body:', Object.keys(body));
    }

    const { name, email, password, businessName, businessDescription, businessCategory, phoneNumber } = SignupSchema.parse(body)
    
    // Remove email logging to prevent PII exposure
    if (process.env.NODE_ENV === 'development') {
      console.log('[SIGNUP] Validated inputs - processing signup');
    }

  const existingUser = await prisma.user.findUnique({ where: { email } })
  if (existingUser) {
    return NextResponse.json({ errors: { email: ['Email already registered'] } }, { status: 409 })
  }

  const passwordHash = await bcrypt.hash(password, 10)

  // Auto-approve new accounts and create organization + store + free subscription
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      accountStatus: 'APPROVED', // Auto-approve
      approvedAt: new Date(),
      businessName: businessName || null,
      businessDescription: businessDescription || null,
      businessCategory: businessCategory || null,
      phoneNumber: phoneNumber || null,
    },
  })

  if (!user) {
    return NextResponse.json({ errors: { _form: ['Failed to create account. Please try again.'] } }, { status: 500 })
  }

  // Create organization for the user
  const orgSlug = (businessName || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const organization = await prisma.organization.create({
    data: {
      name: businessName || `${name}'s Organization`,
      slug: orgSlug,
      image: null,
    },
  })

  // Create membership linking user to organization as OWNER
  await prisma.membership.create({
    data: {
      userId: user.id,
      organizationId: organization.id,
      role: 'OWNER',
    },
  })

  // Create store for the organization if businessName is provided
  let store = null
  if (businessName) {
    const storeSlug = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const existingStore = await prisma.store.findUnique({ where: { slug: storeSlug } })
    
    if (!existingStore) {
      store = await prisma.store.create({
        data: {
          organizationId: organization.id,
          name: businessName,
          slug: storeSlug,
          subdomain: storeSlug,
          description: businessDescription || null,
          email: email,
          country: 'BD', // Default to Bangladesh
          currency: 'BDT',
          timezone: 'Asia/Dhaka',
          locale: 'en',
        },
      })

      // Get FREE plan and create subscription
      const freePlan = await prisma.subscriptionPlanModel.findFirst({
        where: { slug: 'free' },
      })

      if (freePlan) {
        await createTrialSubscription(store.id, freePlan.id)
      } else {
        console.warn(`⚠️ FREE subscription plan not found. Subscription not created for store: ${store.id}`)
      }
    }
  }

  // Send welcome notification
  await prisma.notification.create({
    data: {
      userId: user.id,
      type: 'ACCOUNT_APPROVED',
      title: 'Welcome to StormCom!',
      message: store 
        ? `Your account has been created successfully! Your store "${businessName}" is ready with a free plan.`
        : 'Your account has been created successfully! You can now create your first store.',
      actionUrl: store ? '/dashboard' : '/onboarding',
      actionLabel: store ? 'Go to Dashboard' : 'Create Store',
    },
  })

  await prisma.platformActivity.create({
    data: {
      targetUserId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      description: `New user auto-approved: ${name} (${email})${store ? ' with store' : ''}`,
      metadata: JSON.stringify({ 
        businessName: businessName || null, 
        businessCategory: businessCategory || null, 
        organizationId: organization.id,
        storeId: store?.id || null,
        autoApproved: true 
      }),
    },
  })

  // Notify super admins about new registration (informational only)
  const superAdmins = await prisma.user.findMany({ where: { isSuperAdmin: true }, select: { id: true } })
  if (superAdmins.length > 0) {
    await prisma.notification.createMany({
      data: superAdmins.map(admin => ({
        userId: admin.id,
        type: 'NEW_USER_REGISTERED' as const,
        title: 'New User Registered',
        message: `${name} (${email}) has registered${store ? ` and created store "${businessName}"` : ''}.`,
        actionUrl: '/admin/users',
        actionLabel: 'View Users',
        data: JSON.stringify({ userId: user.id, organizationId: organization.id, storeId: store?.id || null }),
      })),
    })
  }

  return NextResponse.json({ 
    success: true, 
    message: store 
      ? `Account created successfully! Your store "${businessName}" is ready with a free plan.`
      : 'Account created successfully! You can now create your first store.' 
  })
  } catch (error) {
    // Handle Zod validation errors with 400 status
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { errors: { _form: error.issues.map((e) => e.message) } },
        { status: 400 }
      );
    }
    
    // Only log errors in development to avoid PII exposure
    if (process.env.NODE_ENV === 'development') {
      console.error('[SIGNUP] Error:', error);
    }
    
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { errors: { _form: [message] } },
      { status: 500 }
    );
  }
});

