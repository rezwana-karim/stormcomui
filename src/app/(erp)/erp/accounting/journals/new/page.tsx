/**
 * New Journal Entry Page
 * Server component that provides initial data for journal entry form
 */

import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { JournalEntryForm } from './journal-entry-form';

export const metadata: Metadata = {
  title: 'New Journal Entry | StormCom',
  description: 'Create a new general ledger journal entry',
};

export default async function NewJournalEntryPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.organizationId) {
    redirect('/auth/signin');
  }

  // Fetch Chart of Accounts for dropdown
  const accounts = await prisma.erpChartOfAccount.findMany({
    where: {
      organizationId: session.user.organizationId,
      isActive: true,
    },
    select: {
      id: true,
      accountCode: true,
      accountName: true,
      accountType: true,
      parentId: true,
    },
    orderBy: { accountCode: 'asc' },
  });

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">New Journal Entry</h1>
        <p className="text-muted-foreground">
          Create a new general ledger journal entry with balanced debits and credits
        </p>
      </div>

      <JournalEntryForm accounts={accounts} organizationId={session.user.organizationId} />
    </div>
  );
}
