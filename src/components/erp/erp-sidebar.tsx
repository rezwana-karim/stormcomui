"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { usePathname } from "next/navigation"
import {
  IconPackage,
  IconTruck,
  IconBuildingWarehouse,
  IconClipboardList,
  IconShoppingCart,
  IconReceipt,
  IconCalculator,
  IconFileText,
  IconCheckbox,
  IconChartBar,
  IconSettings,
  IconBoxSeam,
  IconBuildingStore,
  IconCoin,
  IconCreditCard,
  IconBuildingBank,
  IconAlertTriangle,
  IconFileInvoice,
  IconTransferIn,
} from "@tabler/icons-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const erpNavConfig = {
  navMain: [
    {
      title: "ERP Dashboard",
      url: "/erp/dashboard",
      icon: IconChartBar,
      permission: undefined, // Everyone can access
    },
    {
      title: "Master Data",
      url: "/erp/master-data",
      icon: IconSettings,
      permission: "erp:master-data:read",
      items: [
        {
          title: "Items",
          url: "/erp/master-data/items",
          icon: IconPackage,
          permission: "erp:items:read",
        },
        {
          title: "Suppliers",
          url: "/erp/master-data/suppliers",
          icon: IconTruck,
          permission: "erp:suppliers:read",
        },
        {
          title: "Warehouses",
          url: "/erp/master-data/warehouses",
          icon: IconBuildingWarehouse,
          permission: "erp:warehouses:read",
        },
        {
          title: "Locations",
          url: "/erp/master-data/locations",
          icon: IconBoxSeam,
          permission: "erp:locations:read",
        },
        {
          title: "Chart of Accounts",
          url: "/erp/master-data/chart-of-accounts",
          icon: IconFileText,
          permission: "erp:chart-of-accounts:read",
        },
      ],
    },
    {
      title: "Inventory",
      url: "/erp/inventory",
      icon: IconBoxSeam,
      permission: "erp:inventory:read",
      items: [
        {
          title: "Stock On Hand",
          url: "/erp/inventory/stock",
          icon: IconBuildingWarehouse,
          permission: "erp:stock:read",
        },
        {
          title: "Lots & Batches",
          url: "/erp/inventory/lots",
          icon: IconClipboardList,
          permission: "erp:lots:read",
        },
        {
          title: "Quarantine",
          url: "/erp/inventory/quarantine",
          icon: IconAlertTriangle,
          permission: "erp:quarantine:read",
        },
        {
          title: "Adjustments",
          url: "/erp/inventory/adjustments",
          icon: IconFileText,
          permission: "erp:adjustments:read",
        },
        {
          title: "Transfers",
          url: "/erp/inventory/transfers",
          icon: IconTransferIn,
          permission: "erp:transfers:read",
        },
      ],
    },
    {
      title: "Procurement",
      url: "/erp/procurement",
      icon: IconShoppingCart,
      permission: "erp:procurement:read",
      items: [
        {
          title: "Purchase Orders",
          url: "/erp/procurement/purchase-orders",
          icon: IconFileInvoice,
          permission: "erp:purchase-orders:read",
        },
        {
          title: "Goods Receipt",
          url: "/erp/procurement/grn",
          icon: IconReceipt,
          permission: "erp:grn:read",
        },
        {
          title: "Supplier Bills",
          url: "/erp/procurement/supplier-bills",
          icon: IconFileText,
          permission: "erp:supplier-bills:read",
        },
      ],
    },
    {
      title: "Sales",
      url: "/erp/sales",
      icon: IconBuildingStore,
      permission: "erp:sales:read",
      items: [
        {
          title: "Sales Orders",
          url: "/erp/sales/sales-orders",
          icon: IconFileInvoice,
          permission: "erp:sales-orders:read",
        },
        {
          title: "Shipments",
          url: "/erp/sales/shipments",
          icon: IconTruck,
          permission: "erp:shipments:read",
        },
        {
          title: "Returns",
          url: "/erp/sales/returns",
          icon: IconTransferIn,
          permission: "erp:returns:read",
        },
      ],
    },
    {
      title: "Accounting",
      url: "/erp/accounting",
      icon: IconCalculator,
      permission: "erp:accounting:read",
      items: [
        {
          title: "GL Journals",
          url: "/erp/accounting/journals",
          icon: IconFileText,
          permission: "erp:journals:read",
        },
        {
          title: "Accounts Payable",
          url: "/erp/accounting/ap",
          icon: IconCreditCard,
          permission: "erp:ap:read",
        },
        {
          title: "Accounts Receivable",
          url: "/erp/accounting/ar",
          icon: IconCoin,
          permission: "erp:ar:read",
        },
        {
          title: "Bank Reconciliation",
          url: "/erp/accounting/bank",
          icon: IconBuildingBank,
          permission: "erp:bank:read",
        },
      ],
    },
    {
      title: "Approvals",
      url: "/erp/approvals",
      icon: IconCheckbox,
      permission: "erp:approvals:read",
    },
    {
      title: "Reports",
      url: "/erp/reports",
      icon: IconChartBar,
      permission: "erp:reports:read",
    },
  ],
}

export function ErpSidebar() {
  const { data: session } = useSession()

  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/erp/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <IconPackage className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">ERP System</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Pharma Management
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={erpNavConfig.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser 
          user={{
            name: session?.user?.name || "Guest",
            email: session?.user?.email || "",
            avatar: session?.user?.image || "/avatars/default.svg",
          }} 
        />
      </SidebarFooter>
    </Sidebar>
  )
}
