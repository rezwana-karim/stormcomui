import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { APInvoiceDetail } from "./ap-invoice-detail";

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps) {
  return {
    title: `AP Invoice #${params.id} | StormCom`,
  };
}

export default async function APInvoiceDetailPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.organizationId) {
    redirect("/api/auth/signin");
  }

  const organizationId = session.user.organizationId;

  const invoice = await prisma.erpAPInvoice.findFirst({
    where: {
      id: params.id,
      organizationId,
    },
    include: {
      supplier: {
        select: {
          code: true,
          name: true,
        },
      },
      payments: {
        orderBy: { paymentDate: "desc" },
      },
    },
  });

  if (!invoice) {
    notFound();
  }

  const hasPaymentPermission = session.user.permissions?.includes("accounting:create") || false;

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <APInvoiceDetail invoice={invoice} hasPaymentPermission={hasPaymentPermission} />
    </div>
  );
}
