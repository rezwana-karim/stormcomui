/**
 * Subscription State Machine
 *
 * Manages subscription lifecycle state transitions with validation.
 * Implements a strict finite state machine where each transition must
 * be explicitly defined (no implicit jumps between states).
 */

import type { SubscriptionStatus, SubscriptionChangeType } from '@prisma/client';

interface StateTransition {
  from: SubscriptionStatus;
  to: SubscriptionStatus;
  changeType: SubscriptionChangeType;
}

const VALID_TRANSITIONS: StateTransition[] = [
  // Trial transitions
  { from: 'TRIAL', to: 'ACTIVE', changeType: 'TRIAL_CONVERTED' },
  { from: 'TRIAL', to: 'EXPIRED', changeType: 'EXPIRED' },
  { from: 'TRIAL', to: 'CANCELLED', changeType: 'CANCELLED' },

  // Active transitions
  { from: 'ACTIVE', to: 'ACTIVE', changeType: 'RENEWED' },
  { from: 'ACTIVE', to: 'ACTIVE', changeType: 'UPGRADED' },
  { from: 'ACTIVE', to: 'ACTIVE', changeType: 'DOWNGRADED' },
  { from: 'ACTIVE', to: 'GRACE_PERIOD', changeType: 'GRACE_ENTERED' },
  { from: 'ACTIVE', to: 'CANCELLED', changeType: 'CANCELLED' },
  { from: 'ACTIVE', to: 'SUSPENDED', changeType: 'SUSPENDED' },

  // Grace period transitions
  { from: 'GRACE_PERIOD', to: 'ACTIVE', changeType: 'PAYMENT_SUCCESS' },
  { from: 'GRACE_PERIOD', to: 'EXPIRED', changeType: 'EXPIRED' },
  { from: 'GRACE_PERIOD', to: 'SUSPENDED', changeType: 'SUSPENDED' },

  // Past due transitions
  { from: 'PAST_DUE', to: 'ACTIVE', changeType: 'PAYMENT_SUCCESS' },
  { from: 'PAST_DUE', to: 'GRACE_PERIOD', changeType: 'GRACE_ENTERED' },
  { from: 'PAST_DUE', to: 'EXPIRED', changeType: 'EXPIRED' },
  { from: 'PAST_DUE', to: 'SUSPENDED', changeType: 'SUSPENDED' },

  // Expired transitions
  { from: 'EXPIRED', to: 'ACTIVE', changeType: 'REACTIVATED' },
  { from: 'EXPIRED', to: 'SUSPENDED', changeType: 'SUSPENDED' },

  // Suspended transitions
  { from: 'SUSPENDED', to: 'ACTIVE', changeType: 'REACTIVATED' },

  // Cancelled transitions (can only reactivate)
  { from: 'CANCELLED', to: 'ACTIVE', changeType: 'REACTIVATED' },
];

export function isValidTransition(
  from: SubscriptionStatus,
  to: SubscriptionStatus,
  changeType: SubscriptionChangeType
): boolean {
  return VALID_TRANSITIONS.some(
    (t) => t.from === from && t.to === to && t.changeType === changeType
  );
}

export function getValidNextStates(current: SubscriptionStatus): SubscriptionStatus[] {
  const nextStates = VALID_TRANSITIONS
    .filter((t) => t.from === current)
    .map((t) => t.to);
  return [...new Set(nextStates)];
}

export function getRequiredChangeType(
  from: SubscriptionStatus,
  to: SubscriptionStatus
): SubscriptionChangeType | null {
  const transition = VALID_TRANSITIONS.find(
    (t) => t.from === from && t.to === to
  );
  return transition?.changeType ?? null;
}

export function canAccessStore(status: SubscriptionStatus): boolean {
  return ['TRIAL', 'ACTIVE', 'GRACE_PERIOD', 'PAST_DUE'].includes(status);
}

export function isReadOnlyAccess(status: SubscriptionStatus): boolean {
  return status === 'EXPIRED';
}

export function isFullyBlocked(status: SubscriptionStatus): boolean {
  return status === 'SUSPENDED';
}

export function getRemainingDays(endDate: Date | null): number {
  if (!endDate) return 0;
  const now = new Date();
  const diff = endDate.getTime() - now.getTime();
  // Use Math.floor to count only COMPLETE days remaining
  // This ensures the countdown decreases properly each day
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function isExpiringSoon(endDate: Date | null, thresholdDays = 5): boolean {
  const remaining = getRemainingDays(endDate);
  return remaining > 0 && remaining <= thresholdDays;
}

export function getExpiryDate(
  status: SubscriptionStatus,
  trialEndsAt: Date | null,
  currentPeriodEnd: Date | null,
  graceEndsAt: Date | null
): Date | null {
  switch (status) {
    case 'TRIAL':
      return trialEndsAt;
    case 'ACTIVE':
    case 'PAST_DUE':
      return currentPeriodEnd;
    case 'GRACE_PERIOD':
      return graceEndsAt;
    default:
      return null;
  }
}
