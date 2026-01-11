import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IconAlertTriangle, IconBox, IconClock, IconFileCheck } from "@tabler/icons-react";

export const metadata = {
  title: "ERP Dashboard",
  description: "Pharmaceutical ERP Dashboard with key metrics and alerts",
};

export default async function ErpDashboardPage() {
  const session = await getServerSession(authOptions);

  // TODO: Fetch real metrics from services
  // const nearExpiryCount = await reportingService.getNearExpiryCount(organizationId);
  // const quarantineCount = await inventoryService.getQuarantineCount(organizationId);
  // const lowStockCount = await inventoryService.getLowStockCount(organizationId);
  // const pendingApprovalsCount = await approvalService.getPendingCount(organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">ERP Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {session?.user?.name || "User"}. Here&apos;s your pharmaceutical operations overview.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Near Expiry</CardTitle>
            <IconClock className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Items expiring in 30 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quarantine</CardTitle>
            <IconAlertTriangle className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Lots awaiting QA approval
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <IconBox className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Items below threshold
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <IconFileCheck className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Requests awaiting approval
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common tasks and workflows
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <a href="/erp/procurement/purchase-orders/new" className="flex items-center space-x-4 rounded-lg border p-4 hover:bg-accent">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium leading-none">Create Purchase Order</p>
              <p className="text-sm text-muted-foreground">Start a new procurement request</p>
            </div>
          </a>
          <a href="/erp/procurement/grn/new" className="flex items-center space-x-4 rounded-lg border p-4 hover:bg-accent">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium leading-none">Receive Goods</p>
              <p className="text-sm text-muted-foreground">Create a goods receipt note</p>
            </div>
          </a>
          <a href="/erp/sales/sales-orders/new" className="flex items-center space-x-4 rounded-lg border p-4 hover:bg-accent">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium leading-none">Create Sales Order</p>
              <p className="text-sm text-muted-foreground">Process a new customer order</p>
            </div>
          </a>
          <a href="/erp/inventory/adjustments/new" className="flex items-center space-x-4 rounded-lg border p-4 hover:bg-accent">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium leading-none">Adjust Inventory</p>
              <p className="text-sm text-muted-foreground">Record a stock adjustment</p>
            </div>
          </a>
          <a href="/erp/inventory/quarantine" className="flex items-center space-x-4 rounded-lg border p-4 hover:bg-accent">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium leading-none">Review Quarantine</p>
              <p className="text-sm text-muted-foreground">Approve or reject lots</p>
            </div>
          </a>
          <a href="/erp/approvals" className="flex items-center space-x-4 rounded-lg border p-4 hover:bg-accent">
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium leading-none">Pending Approvals</p>
              <p className="text-sm text-muted-foreground">Review and approve requests</p>
            </div>
          </a>
        </CardContent>
      </Card>

      {/* Recent Activity Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Latest transactions and updates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No recent activity to display.</p>
        </CardContent>
      </Card>
    </div>
  );
}
