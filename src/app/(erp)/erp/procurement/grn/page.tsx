import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

import GRNListClient from "./grn-list-client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function getGRNs(organizationId: string) {
  return await prisma.erpGRN.findMany({
    where: { organizationId },
    include: {
      purchaseOrder: {
        select: {
          id: true,
          poNumber: true,
          supplier: {
            select: { name: true },
          },
        },
      },
      warehouse: {
        select: { name: true },
      },
    },
    orderBy: { receiveDate: "desc" },
  });
}

export default async function GRNListPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
  });

  if (!membership) {
    return <div>No organization found</div>;
  }

  const grns = await getGRNs(membership.organizationId);

  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <GRNListClient initialData={grns} />
    </Suspense>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-full" />
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
