import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/brokers/[id]/analytics - Get analytics for a single broker
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const broker = await db.broker.findUnique({
      where: { id },
    });

    if (!broker) {
      return NextResponse.json({ error: 'الوسيط غير موجود' }, { status: 404 });
    }

    const commissions = await db.commission.findMany({
      where: { brokerId: id },
    });

    const pendingCommissions = commissions.filter((c) => c.status === 'pending').length;
    const paidCommissions = commissions.filter((c) => c.status === 'paid').length;
    const cancelledCommissions = commissions.filter((c) => c.status === 'cancelled').length;

    const totalCommissionAmountSYP = commissions
      .filter((c) => c.currency === 'SYP')
      .reduce((sum, c) => sum + c.commissionAmount, 0);
    const totalCommissionAmountUSD = commissions
      .filter((c) => c.currency === 'USD')
      .reduce((sum, c) => sum + c.commissionAmount, 0);

    const sellCount = commissions.filter((c) => c.processType === 'sell').length;
    const rentCount = commissions.filter((c) => c.processType === 'rent').length;
    const propertyCount = commissions.filter((c) => c.entityType === 'property').length;
    const carCount = commissions.filter((c) => c.entityType === 'car').length;

    const averageRate =
      commissions.length > 0
        ? commissions.reduce((sum, c) => sum + c.commissionRate, 0) / commissions.length
        : 0;

    // Monthly commissions for last 6 months
    const now = new Date();
    const monthlyCommissions: { month: string; amountSYP: number; amountUSD: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      const monthLabel = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, '0')}`;

      const monthCommissions = commissions.filter((c) => {
        const date = new Date(c.date);
        return date >= monthStart && date <= monthEnd;
      });

      const amountSYP = monthCommissions
        .filter((c) => c.currency === 'SYP')
        .reduce((sum, c) => sum + c.commissionAmount, 0);
      const amountUSD = monthCommissions
        .filter((c) => c.currency === 'USD')
        .reduce((sum, c) => sum + c.commissionAmount, 0);

      monthlyCommissions.push({ month: monthLabel, amountSYP, amountUSD });
    }

    const analytics = {
      brokerId: id,
      brokerName: broker.name,
      totalCommissions: commissions.length,
      totalCommissionAmountSYP,
      totalCommissionAmountUSD,
      pendingCommissions,
      paidCommissions,
      cancelledCommissions,
      sellCount,
      rentCount,
      propertyCount,
      carCount,
      averageRate: Math.round(averageRate * 100) / 100,
      monthlyCommissions,
    };

    return NextResponse.json({ data: analytics });
  } catch (error) {
    console.error('Error fetching broker analytics:', error);
    return NextResponse.json(
      { error: 'فشل في جلب إحصائيات الوسيط' },
      { status: 500 }
    );
  }
}
