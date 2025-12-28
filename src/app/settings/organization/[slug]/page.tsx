import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { organizationService } from "@/lib/services/organization.service";
import { OrganizationSettingsClient } from "./settings-client";

export const metadata = {
  title: "Organization Settings",
  description: "Manage your organization settings and members",
};

interface OrganizationSettingsPageProps {
  params: Promise<{ slug: string }>;
}

export default async function OrganizationSettingsPage({
  params,
}: OrganizationSettingsPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  // Await params in Next.js 16+
  const { slug } = await params;

  // Get organization and verify membership
  const organization = await organizationService.getBySlug(slug, session.user.id);

  if (!organization) {
    redirect("/dashboard");
  }

  // Check if user is a member
  const membership = organization.memberships;
  if (!membership || membership.length === 0) {
    redirect("/dashboard");
  }

  // Cast to organization-level role type (filter out platform/store roles)
  const prismaRole = membership[0]?.role;
  const organizationRoles = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
  type OrganizationRole = typeof organizationRoles[number];
  const userRole: OrganizationRole = organizationRoles.includes(prismaRole as OrganizationRole) 
    ? (prismaRole as OrganizationRole) 
    : 'VIEWER';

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
                <OrganizationSettingsClient
                  organizationSlug={slug}
                  organizationName={organization.name}
                  userRole={userRole}
                />
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
