import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/brokers/analytics - Get analytics for ALL brokers
export async function GET() {
  try {
    const brokers = await db.broker.findMany({
      include: {
        commissions: true,
      },
    });

    const analytics = brokers.map((broker) => {
      const commissions = broker.commissions;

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

      return {
        brokerId: broker.id,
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
      };
    });

    // Sort by total commission amount (SYP + USD combined logic: prioritize SYP then USD)
    analytics.sort((a, b) => {
      const totalA = a.totalCommissionAmountSYP + a.totalCommissionAmountUSD;
      const totalB = b.totalCommissionAmountSYP + b.totalCommissionAmountUSD;
      return totalB - totalA;
    });

    return NextResponse.json({ data: analytics });
  } catch (error) {
    console.error('Error fetching brokers analytics:', error);
    return NextResponse.json(
      { error: 'فشل في جلب إحصائيات الوسطاء' },
      { status: 500 }
    );
  }
}
