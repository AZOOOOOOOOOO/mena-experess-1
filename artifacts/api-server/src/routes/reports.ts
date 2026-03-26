import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";
import { gte } from "drizzle-orm";

const router: IRouter = Router();

router.get("/financial", async (req, res) => {
  try {
    const { period } = req.query;

    let startDate: Date | undefined;
    const now = new Date();

    if (period === "week") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === "year") {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const query = db.select().from(transactionsTable);
    const transactions = startDate
      ? await query.where(gte(transactionsTable.createdAt, startDate))
      : await query;

    const totalAmount = transactions.reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );
    const totalPaid = transactions.reduce(
      (sum, t) => sum + Number(t.paidAmount),
      0
    );
    const pending = transactions.filter((t) => t.status === "pending");
    const received = transactions.filter((t) => t.status === "received");
    const totalPending = pending.reduce((sum, t) => sum + Number(t.amount), 0);
    const totalReceived = received.reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );

    const byMonth: Record<string, { amount: number; count: number }> = {};
    for (const t of transactions) {
      const key = t.createdAt.toISOString().substring(0, 7);
      if (!byMonth[key]) byMonth[key] = { amount: 0, count: 0 };
      byMonth[key].amount += Number(t.amount);
      byMonth[key].count += 1;
    }

    const transactionsByPeriod = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, data]) => ({ period, ...data }));

    res.json({
      totalAmount,
      totalPaid,
      totalPending,
      totalReceived,
      pendingCount: pending.length,
      receivedCount: received.length,
      transactionsByPeriod,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
