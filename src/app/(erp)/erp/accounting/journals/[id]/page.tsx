import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { JournalDetail } from "./journal-detail";

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps) {
  return {
    title: `Journal Entry #${params.id} | StormCom`,
  };
}

export default async function JournalDetailPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.organizationId) {
    redirect("/api/auth/signin");
  }

  const organizationId = session.user.organizationId;

  const journal = await prisma.erpGLJournal.findFirst({
    where: {
      id: params.id,
      organizationId,
    },
    include: {
      lines: {
        include: {
          account: {
            select: {
              accountCode: true,
              accountName: true,
              accountType: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!journal) {
    notFound();
  }

  const hasPostPermission = session.user.permissions?.includes("accounting:create") || false;
  const hasVoidPermission = session.user.permissions?.includes("accounting:delete") || false;

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <JournalDetail
        journal={journal}
        hasPostPermission={hasPostPermission}
        hasVoidPermission={hasVoidPermission}
      />
    </div>
  );
}
