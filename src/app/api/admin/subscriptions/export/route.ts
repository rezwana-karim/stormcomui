/**
 * GET /api/admin/subscriptions/export
 * Superadmin: Export subscription or payment data as CSV.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { exportSubscriptionReport, exportPaymentReport } from '@/lib/subscription';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isSuperAdmin: true },
  });

  if (!user?.isSuperAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') ?? 'subscriptions';

  try {
    const csv = type === 'payments'
      ? await exportPaymentReport()
      : await exportSubscriptionReport();

    const filename = `${type}-export-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (e) {
    console.error('[admin/subscriptions/export]', e);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
