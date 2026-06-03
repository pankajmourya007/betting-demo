import { Router, Response } from "express";
import prisma from "../db";
import { authenticateJWT, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Place a new virtual bet
router.post("/place", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { outcomeId, stake } = req.body;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!outcomeId || typeof stake !== "number" || stake <= 0) {
      return res.status(400).json({ error: "Invalid outcome selection or stake amount" });
    }

    // Retrieve outcome, market, and event to validate
    const outcome = await prisma.outcome.findUnique({
      where: { id: outcomeId },
      include: {
        market: {
          include: {
            event: true
          }
        }
      }
    });

    if (!outcome) {
      return res.status(404).json({ error: "Outcome selection not found" });
    }

    if (outcome.status !== "OPEN" || outcome.market.status !== "OPEN") {
      return res.status(400).json({ error: "This betting selection is currently suspended or closed" });
    }

    const event = outcome.market.event;
    if (event.status !== "LIVE" && event.status !== "UPCOMING") {
      return res.status(400).json({ error: "This event is no longer active for betting" });
    }

    // Get user and check balance
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ error: "User profile not found" });
    }

    if (user.balance < stake) {
      return res.status(400).json({ error: "Insufficient virtual coins. Please check your wallet." });
    }

    const lockedOdds = outcome.odds;
    const potentialReturn = parseFloat((stake * lockedOdds).toFixed(2));

    // Place bet in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct balance
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: stake } }
      });

      // Create bet
      const bet = await tx.bet.create({
        data: {
          userId,
          outcomeId,
          stake,
          odds: lockedOdds,
          potentialReturn,
          status: "PENDING"
        },
        include: {
          outcome: {
            include: {
              market: {
                include: {
                  event: true
                }
              }
            }
          }
        }
      });

      // Log transaction
      await tx.transaction.create({
        data: {
          userId,
          amount: -stake,
          type: "BET_PLACE",
          balanceAfter: updatedUser.balance,
          referenceId: bet.id
        }
      });

      return { bet, balance: updatedUser.balance };
    });

    res.status(201).json({
      message: "Bet placed successfully",
      bet: result.bet,
      newBalance: result.balance
    });
  } catch (error: any) {
    console.error("Place bet error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get logged in user's betting history
router.get("/my-bets", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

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
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    res.json({ bets });
  } catch (error: any) {
    console.error("Get my bets error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
