import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

import StockOnHandClient from "./stock-client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function getStockBalances(organizationId: string) {
  return await prisma.erpStockBalance.findMany({
    where: { organizationId },
    include: {
      item: {
        select: {
          name: true,
          sku: true,
          requiresPrescription: true,
        },
      },
      lot: {
        select: {
          lotNumber: true,
          expiryDate: true,
          status: true,
        },
      },
      warehouse: {
        select: {
          name: true,
          code: true,
        },
      },
    },
    orderBy: [
      { item: { name: "asc" } },
      { lot: { expiryDate: "asc" } },
    ],
  });
}

export default async function StockOnHandPage() {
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

  const stock = await getStockBalances(membership.organizationId);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <Suspense fallback={<LoadingSkeleton />}>
        <StockOnHandClient initialData={stock} />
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
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
