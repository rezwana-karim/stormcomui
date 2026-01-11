/**
 * GL Journals List
 * 
 * List and manage General Ledger journal entries
 * Shows all journal entries (manual and system-generated)
 */

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { JournalsClient } from "./journals-client";

export const metadata = {
  title: "GL Journals | StormCom ERP",
  description: "General Ledger journal entries management",
};

interface JournalLine {
  debit: number | null;
  credit: number | null;
  account: {
    accountCode: string;
    accountName: string;
  };
}

interface JournalWithLines {
  id: string;
  journalNumber: string;
  journalDate: Date;
  description: string | null;
  status: string;
  sourceType: string | null;
  createdAt: Date;
  postedAt: Date | null;
  postedBy: string | null;
  lines: JournalLine[];
}

async function getJournals(organizationId: string) {
  const journals = await prisma.erpGLJournal.findMany({
    where: {
      organizationId,
    },
    include: {
      lines: {
        include: {
          account: {
            select: {
              accountCode: true,
              accountName: true,
            },
          },
        },
      },
    },
    orderBy: {
      journalDate: "desc",
    },
  }) as JournalWithLines[];

  return journals.map((journal) => {
    const totalDebit = journal.lines.reduce(
      (sum, line) => sum + (line.debit || 0),
      0
    );
    const totalCredit = journal.lines.reduce(
      (sum, line) => sum + (line.credit || 0),
      0
    );

    return {
      id: journal.id,
      journalNumber: journal.journalNumber,
      journalDate: journal.journalDate,
      description: journal.description,
      status: journal.status,
      source: journal.sourceType || "MANUAL",
      totalDebit,
      totalCredit,
      lineCount: journal.lines.length,
      createdBy: "System",
      createdAt: journal.createdAt,
      postedAt: journal.postedAt,
      postedBy: journal.postedBy,
    };
  });
}

export default async function JournalsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  // Get user's active organization
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
    },
    include: {
      organization: true,
    },
  });

  if (!membership) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">No Organization</h2>
          <p className="text-muted-foreground mt-2">
            You need to be a member of an organization to view journals.
          </p>
        </div>
      </div>
    );
  }

  const journals = await getJournals(membership.organizationId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">GL Journals</h1>
          <p className="text-muted-foreground mt-2">
            General Ledger journal entries and postings
          </p>
        </div>
      </div>

      <JournalsClient data={journals} organizationId={membership.organizationId} />
    </div>
  );
}
