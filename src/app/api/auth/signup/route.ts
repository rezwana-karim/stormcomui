import { NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { apiHandler } from '@/lib/api-middleware'
import prisma from '@/lib/prisma'

const SignupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  businessName: z.string().max(100).optional(),
  businessDescription: z.string().max(500).optional(),
  businessCategory: z.string().max(50).optional(),
  phoneNumber: z.string().max(20).optional(),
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

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      accountStatus: 'PENDING',
      businessName: businessName || null,
      businessDescription: businessDescription || null,
      businessCategory: businessCategory || null,
      phoneNumber: phoneNumber || null,
    },
  })

  if (!user) {
    return NextResponse.json({ errors: { _form: ['Failed to create account. Please try again.'] } }, { status: 500 })
  }

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: 'ACCOUNT_PENDING',
      title: 'Account Pending Approval',
      message: 'Your account has been created and is pending approval. We will notify you once your account is reviewed.',
      actionUrl: '/account-pending',
      actionLabel: 'Learn More',
    },
  })

  let storeRequest = null
  if (businessName) {
    const storeSlug = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const existingStore = await prisma.store.findUnique({ where: { slug: storeSlug } })
    const existingRequest = await prisma.storeRequest.findFirst({ where: { storeSlug, status: 'PENDING' } })
    if (!existingStore && !existingRequest) {
      storeRequest = await prisma.storeRequest.create({
        data: {
          userId: user.id,
          storeName: businessName,
          storeSlug,
          storeDescription: businessDescription || null,
          businessName: businessName,
          businessCategory: businessCategory || null,
          businessEmail: email,
          businessPhone: phoneNumber || null,
          status: 'PENDING',
        },
      })
    }
  }

  await prisma.platformActivity.create({
    data: {
      targetUserId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      description: `New user registration: ${name} (${email})${storeRequest ? ' with store request' : ''}`,
      metadata: JSON.stringify({ businessName: businessName || null, businessCategory: businessCategory || null, storeRequestId: storeRequest?.id || null }),
    },
  })

  const superAdmins = await prisma.user.findMany({ where: { isSuperAdmin: true }, select: { id: true } })
  if (superAdmins.length > 0) {
    const notificationData = storeRequest ? {
      type: 'STORE_REQUEST_PENDING' as const,
      title: 'New Store Request',
      message: `New user "${name}" (${email}) has registered with store request "${businessName}".`,
      actionUrl: '/admin/stores/requests',
      actionLabel: 'Review Store Request',
    } : {
      type: 'NEW_USER_REGISTERED' as const,
      title: 'New User Registration',
      message: `New user "${name}" (${email}) has registered and is waiting for approval.`,
      actionUrl: '/admin/users/pending',
      actionLabel: 'Review',
    }

    await prisma.notification.createMany({
      data: superAdmins.map(admin => ({
        userId: admin.id,
        ...notificationData,
        data: JSON.stringify({ userId: user.id, businessName: businessName || null, storeRequestId: storeRequest?.id || null }),
      })),
    })
  }

  return NextResponse.json({ success: true, message: 'Account created successfully! Your account is pending approval. You will be notified once approved.' })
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

