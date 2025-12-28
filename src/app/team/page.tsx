import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { getCurrentOrganizationId } from "@/lib/get-current-user";
import { organizationService } from "@/lib/services/organization.service";
import { TeamPageClient } from "./team-client";

export const metadata = {
  title: "Team",
  description: "Manage your team members and roles",
};

interface TeamPageProps {
  searchParams: Promise<{ storeId?: string; tab?: string }>;
}

export default async function TeamPage({ searchParams }: TeamPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  // Await searchParams in Next.js 16+
  const params = await searchParams;
  const storeId = params.storeId;
  const activeTab = params.tab || 'organization';

  // Get current organization context
  const organizationId = await getCurrentOrganizationId();
  
  let organization = null;
  let userRole: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER' | undefined;

  if (organizationId) {
    organization = await organizationService.getById(organizationId, session.user.id);
    if (organization?.memberships && organization.memberships.length > 0) {
      userRole = organization.memberships[0].role as 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
    }
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="px-4 lg:px-6">
                <TeamPageClient
                  organizationSlug={organization?.slug}
                  organizationName={organization?.name}
                  userRole={userRole}
                  storeId={storeId || organization?.store?.id}
                  defaultTab={activeTab}
                />
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
