import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

import PurchaseOrdersClient from "./po-list-client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function getPurchaseOrders(organizationId: string) {
  return await prisma.erpPurchaseOrder.findMany({
    where: { organizationId },
    include: {
      supplier: { select: { name: true, code: true } },
    },
    orderBy: { orderDate: "desc" },
  });
}

export default async function PurchaseOrdersPage() {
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

  const orders = await getPurchaseOrders(membership.organizationId);

  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <PurchaseOrdersClient initialData={orders} />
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
