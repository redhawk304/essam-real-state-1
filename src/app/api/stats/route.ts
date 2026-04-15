import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/stats - Dashboard statistics
export async function GET() {
  try {
    // Run all aggregation queries in parallel
    const [
      totalProperties,
      totalCars,
      totalOwners,
      totalCustomers,
      totalBrokers,
      activeContracts,
      pendingPayments,
      overduePayments,
      rentedProperties,
      soldProperties,
      rentedCars,
      soldCars,
      incomeSYP,
      incomeUSD,
      expenseSYP,
      expenseUSD,
      commissionsSYP,
      commissionsUSD,
      pendingCommissions,
    ] = await Promise.all([
      // Counts
      db.property.count(),
      db.car.count(),
      db.owner.count(),
      db.customer.count(),
      db.broker.count(),
      db.rentalContract.count({ where: { status: 'active' } }),
      db.payment.count({ where: { status: 'pending' } }),
      db.payment.count({ where: { status: 'overdue' } }),
      db.property.count({ where: { status: 'rented' } }),
      db.property.count({ where: { status: 'sold' } }),
      db.car.count({ where: { status: 'rented' } }),
      db.car.count({ where: { status: 'sold' } }),
      // Financial totals
      db.transaction.aggregate({
        where: { type: 'income', currency: 'SYP' },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: { type: 'income', currency: 'USD' },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: { type: 'expense', currency: 'SYP' },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: { type: 'expense', currency: 'USD' },
        _sum: { amount: true },
      }),
      // Broker commissions
      db.commission.aggregate({
        where: { currency: 'SYP' },
        _sum: { commissionAmount: true },
      }),
      db.commission.aggregate({
        where: { currency: 'USD' },
        _sum: { commissionAmount: true },
      }),
      db.commission.count({ where: { status: 'pending' } }),
    ]);

    // Recent activity
    const recentContracts = await db.rentalContract.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { name: true } },
        property: { select: { title: true } },
        car: { select: { title: true } },
      },
    });

    // Payment stats for current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const [paidThisMonth, pendingThisMonth] = await Promise.all([
      db.payment.aggregate({
        where: {
          status: 'paid',
          paidDate: { gte: startOfMonth, lte: endOfMonth },
        },
        _sum: { amount: true },
      }),
      db.payment.count({
        where: {
          status: 'pending',
          dueDate: { lte: endOfMonth },
        },
      }),
    ]);

    const stats = {
      totalProperties,
      totalCars,
      totalOwners,
      totalCustomers,
      totalBrokers,
      activeContracts,
      pendingPayments,
      overduePayments,
      rentedProperties,
      soldProperties,
      rentedCars,
      soldCars,
      totalIncomeSYP: incomeSYP._sum.amount || 0,
      totalIncomeUSD: incomeUSD._sum.amount || 0,
      totalExpenseSYP: expenseSYP._sum.amount || 0,
      totalExpenseUSD: expenseUSD._sum.amount || 0,
      totalCommissionsSYP: commissionsSYP._sum.commissionAmount || 0,
      totalCommissionsUSD: commissionsUSD._sum.commissionAmount || 0,
      paidThisMonth: paidThisMonth._sum.amount || 0,
      pendingThisMonth,
      pendingBrokerCommissions: pendingCommissions,
      recentContracts,
    };

    return NextResponse.json({ data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'فشل في جلب الإحصائيات' },
      { status: 500 }
    );
  }
}
