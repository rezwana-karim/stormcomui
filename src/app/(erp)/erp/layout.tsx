/**
 * ERP Layout
 * 
 * Layout for ERP pages with dedicated navigation and authentication checks.
 * Requires user to be authenticated and have ERP module access.
 */

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { ErpSidebar } from "@/components/erp/erp-sidebar";
import { ErpHeader } from "@/components/erp/erp-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const metadata = {
  title: {
    default: "ERP System",
    template: "%s | ERP | StormCom",
  },
  description: "Pharmaceutical ERP & Inventory Management System",
};

export default async function ErpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  // Require authentication
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/erp/dashboard");
  }

  // TODO: Add role-based access check when RBAC is fully implemented
  // For now, all authenticated users can access ERP
  // In production: Check if user has ERP_ACCESS permission

  return (
    <SidebarProvider>
      <ErpSidebar />
      <SidebarInset>
        <ErpHeader />
        <div className="flex flex-1 flex-col">
          <main className="flex-1 p-4 md:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
