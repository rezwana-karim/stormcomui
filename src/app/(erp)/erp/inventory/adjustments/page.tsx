import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

import AdjustmentsClient from "./adjustments-client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function getInventoryAdjustments(organizationId: string) {
  return await prisma.erpInventoryAdjustment.findMany({
    where: { organizationId },
    include: {
      lines: {
        include: {
          item: { select: { name: true, sku: true } },
          lot: { select: { lotNumber: true } },
        },
      },
    },
    orderBy: { adjustmentDate: "desc" },
  });
}

export const metadata = {
  title: "Inventory Adjustments | StormCom ERP",
};

export default async function InventoryAdjustmentsPage() {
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

  const adjustments = await getInventoryAdjustments(membership.organizationId);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <Suspense fallback={<LoadingSkeleton />}>
        <AdjustmentsClient initialData={adjustments} />
      </Suspense>
    </div>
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
