/**
 * Subscription Notification Service
 *
 * Sends automated notifications for subscription lifecycle events.
 * Supports email, in-app, and SMS (abstract) channels.
 */

import { prisma } from '@/lib/prisma';
import type { NotificationType } from '@prisma/client';

interface NotificationPayload {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  data?: Record<string, unknown>;
}

// Channel abstractions for extensibility
interface NotificationChannel {
  send(payload: NotificationPayload): Promise<void>;
}

class InAppChannel implements NotificationChannel {
  async send(payload: NotificationPayload): Promise<void> {
    await prisma.notification.create({
      data: {
        userId: payload.userId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        actionUrl: payload.actionUrl,
        actionLabel: payload.actionLabel,
        data: payload.data ? JSON.stringify(payload.data) : undefined,
      },
    });
  }
}

class EmailChannel implements NotificationChannel {
  async send(payload: NotificationPayload): Promise<void> {
    // In production: integrate with Resend/SendGrid/SES
    console.log(`[email-notification] To: ${payload.userId}, Subject: ${payload.title}`);
    console.log(`[email-notification] Body: ${payload.message}`);
  }
}

// SMS channel implementation removed - not currently in use
// Uncomment when SMS provider integration is needed
// class SmsChannel implements NotificationChannel {
//   async send(payload: NotificationPayload): Promise<void> {
//     // Abstract SMS — integrate with Twilio/Vonage/etc.
//     console.log(`[sms-notification] To: ${payload.userId}, Message: ${payload.message}`);
//   }
// }

const channels: NotificationChannel[] = [
  new InAppChannel(),
  new EmailChannel(),
];

async function sendNotification(payload: NotificationPayload): Promise<void> {
  await Promise.allSettled(
    channels.map((channel) => channel.send(payload))
  );
}

export async function notifyExpiryWarning(
  userId: string,
  storeName: string,
  daysRemaining: number,
  planName: string
): Promise<void> {
  const urgency = daysRemaining <= 1 ? 'urgent' : daysRemaining <= 2 ? 'important' : 'reminder';

  await sendNotification({
    userId,
    type: 'SYSTEM_ANNOUNCEMENT',
    title: `Subscription ${urgency === 'urgent' ? 'expires today' : `expiring in ${daysRemaining} days`}`,
    message: `Your ${planName} plan for "${storeName}" ${
      daysRemaining === 0
        ? 'expires today. Renew now to avoid service interruption.'
        : `will expire in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}. Renew to continue uninterrupted access.`
    }`,
    actionUrl: '/settings/billing',
    actionLabel: 'Renew Now',
    data: { daysRemaining, planName, storeName, urgency },
  });
}

export async function notifyGracePeriod(
  userId: string,
  storeName: string,
  graceEndDate: Date
): Promise<void> {
  const daysLeft = Math.ceil(
    (graceEndDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  await sendNotification({
    userId,
    type: 'SYSTEM_ANNOUNCEMENT',
    title: 'Grace Period Active - Action Required',
    message: `Your subscription for "${storeName}" has entered a grace period. You have ${daysLeft} day${daysLeft > 1 ? 's' : ''} to make a payment before your store becomes read-only.`,
    actionUrl: '/settings/billing',
    actionLabel: 'Make Payment',
    data: { graceEndDate: graceEndDate.toISOString(), daysLeft },
  });
}

export async function notifyPaymentSuccess(
  userId: string,
  amount: number,
  planName: string,
  nextBillingDate: Date
): Promise<void> {
  await sendNotification({
    userId,
    type: 'SYSTEM_ANNOUNCEMENT',
    title: 'Payment Successful',
    message: `Your payment of ৳${amount.toLocaleString()} for the ${planName} plan was successful. Next billing date: ${nextBillingDate.toLocaleDateString()}.`,
    actionUrl: '/settings/billing',
    actionLabel: 'View Receipt',
    data: { amount, planName, nextBillingDate: nextBillingDate.toISOString() },
  });
}

export async function notifyPaymentFailure(
  userId: string,
  amount: number,
  planName: string,
  retryDate: Date | null
): Promise<void> {
  await sendNotification({
    userId,
    type: 'SYSTEM_ANNOUNCEMENT',
    title: 'Payment Failed',
    message: `Your payment of ৳${amount.toLocaleString()} for the ${planName} plan failed. ${
      retryDate
        ? `We will retry on ${retryDate.toLocaleDateString()}.`
        : 'Please update your payment method to avoid service interruption.'
    }`,
    actionUrl: '/settings/billing',
    actionLabel: 'Update Payment',
    data: { amount, planName, retryDate: retryDate?.toISOString() },
  });
}

export async function notifySubscriptionExpired(
  userId: string,
  storeName: string
): Promise<void> {
  await sendNotification({
    userId,
    type: 'SYSTEM_ANNOUNCEMENT',
    title: 'Subscription Expired',
    message: `Your subscription for "${storeName}" has expired. Your store is now in read-only mode. Renew your subscription to regain full access.`,
    actionUrl: '/settings/billing',
    actionLabel: 'Renew Subscription',
    data: { storeName },
  });
}

export async function notifySubscriptionSuspended(
  userId: string,
  storeName: string,
  reason: string
): Promise<void> {
  await sendNotification({
    userId,
    type: 'ACCOUNT_SUSPENDED',
    title: 'Store Suspended',
    message: `Your store "${storeName}" has been suspended. Reason: ${reason}. Contact support for assistance.`,
    data: { storeName, reason },
  });
}
