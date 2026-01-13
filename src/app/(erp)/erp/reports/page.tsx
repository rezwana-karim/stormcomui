/**
 * Reports Index Page
 * Hub for all ERP reports
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/get-current-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  IconPackage, 
  IconAlertTriangle, 
  IconChartBar, 
  IconCalendar,
  IconBuildingWarehouse,
  IconTrendingUp
} from '@tabler/icons-react';

export const metadata = {
  title: 'Reports | ERP',
  description: 'ERP Reporting Dashboard',
};

const reports = [
  {
    title: 'Stock Balance Report',
    description: 'View current stock levels across all warehouses with FEFO sorting',
    href: '/erp/reports/stock',
    icon: IconPackage,
    color: 'text-blue-600 bg-blue-50',
  },
  {
    title: 'Quarantine Report',
    description: 'Monitor items currently in quarantine status',
    href: '/erp/reports/quarantine',
    icon: IconAlertTriangle,
    color: 'text-orange-600 bg-orange-50',
  },
  {
    title: 'Near Expiry Report',
    description: 'Track items approaching expiration for proactive management',
    href: '/erp/reports/stock?nearExpiry=true',
    icon: IconCalendar,
    color: 'text-red-600 bg-red-50',
  },
  {
    title: 'Warehouse Utilization',
    description: 'Analyze storage capacity and utilization by warehouse',
    href: '/erp/reports/stock?groupBy=warehouse',
    icon: IconBuildingWarehouse,
    color: 'text-green-600 bg-green-50',
  },
  {
    title: 'AR Aging Report',
    description: 'Accounts receivable aging analysis by customer',
    href: '/erp/accounting/ar/aging',
    icon: IconTrendingUp,
    color: 'text-purple-600 bg-purple-50',
  },
  {
    title: 'AP Aging Report',
    description: 'Accounts payable aging analysis by supplier',
    href: '/erp/accounting/ap/aging',
    icon: IconChartBar,
    color: 'text-indigo-600 bg-indigo-50',
  },
];

export default async function ReportsPage() {
  const user = await getCurrentUser();

  if (!user?.organizationId) {
    redirect('/dashboard');
  }

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Access inventory, financial, and operational reports
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reports.map((report) => (
          <Link key={report.href} href={report.href}>
            <Card className="h-full cursor-pointer transition-all hover:shadow-md hover:border-primary/50">
              <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <div className={`rounded-lg p-2 ${report.color}`}>
                  <report.icon className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-lg">{report.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  {report.description}
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
