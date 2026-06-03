import { Router, Response } from "express";
import prisma from "../db";
import { authenticateJWT, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Get wallet balance and transactions
router.get("/transactions", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const transactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });

    res.json({ transactions });
  } catch (error: any) {
    console.error("Get transactions error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Profit & Loss Report
router.get("/pl-report", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Fetch user bets to calculate counts
    const bets = await prisma.bet.findMany({
      where: { userId },
      include: {
        outcome: {
          include: {
            market: {
              include: {
                event: {
                  include: {
                    sport: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // Calculations
    const totalBets = bets.length;
    const wonBets = bets.filter(b => b.status === "WON");
    const lostBets = bets.filter(b => b.status === "LOST");
    const pendingBets = bets.filter(b => b.status === "PENDING");

    const totalWonCount = wonBets.length;
    const totalLostCount = lostBets.length;
    const totalPendingCount = pendingBets.length;

    let totalStake = 0;
    let totalReturn = 0;

    bets.forEach(b => {
      totalStake += b.stake;
      if (b.status === "WON") {
        totalReturn += b.potentialReturn;
      }
    });

    const netProfit = totalReturn - totalStake;

    // Daily Profit and Loss (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Grouping win/loss transactions by date
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        createdAt: { gte: sevenDaysAgo },
        type: { in: ["BET_PLACE", "BET_WIN"] }
      },
      orderBy: { createdAt: "asc" }
    });

    // Aggregate by day
    const dailyDataMap: { [key: string]: number } = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toISOString().split("T")[0];
      dailyDataMap[dateString] = 0;
    }

    transactions.forEach(t => {
      const dateString = t.createdAt.toISOString().split("T")[0];
      if (dailyDataMap[dateString] !== undefined) {
        dailyDataMap[dateString] += t.amount;
      }
    });

    const dailyPL = Object.keys(dailyDataMap)
      .sort()
      .map(date => ({
        date,
        profit: parseFloat(dailyDataMap[date].toFixed(2))
      }));

    // Group by Sport profit
    const sportPLMap: { [key: string]: { stake: number, win: number, net: number } } = {};
    bets.forEach(b => {
      const sportName = b.outcome.market.event.sport.name;
      if (!sportPLMap[sportName]) {
        sportPLMap[sportName] = { stake: 0, win: 0, net: 0 };
      }
      sportPLMap[sportName].stake += b.stake;
      if (b.status === "WON") {
        sportPLMap[sportName].win += b.potentialReturn;
      }
      sportPLMap[sportName].net = sportPLMap[sportName].win - sportPLMap[sportName].stake;
    });

    const sportPL = Object.keys(sportPLMap).map(name => ({
      sport: name,
      stake: parseFloat(sportPLMap[name].stake.toFixed(2)),
      winnings: parseFloat(sportPLMap[name].win.toFixed(2)),
      net: parseFloat(sportPLMap[name].net.toFixed(2))
    }));

    res.json({
      summary: {
        totalBets,
        totalWonCount,
        totalLostCount,
        totalPendingCount,
        totalStake: parseFloat(totalStake.toFixed(2)),
        totalReturn: parseFloat(totalReturn.toFixed(2)),
        netProfit: parseFloat(netProfit.toFixed(2))
      },
      dailyPL,
      sportPL
    });
  } catch (error: any) {
    console.error("Get P/L report error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
