import { Router, Response } from "express";
import prisma from "../db";
import { authenticateJWT, requireAdmin, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

// Apply admin protection to all routes in this file
router.use(authenticateJWT);
router.use(requireAdmin);

// USERS MANAGEMENT
// List all users
router.get("/users", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        balance: true,
        createdAt: true
      },
      orderBy: { createdAt: "desc" }
    });
    res.json({ users });
  } catch (error: any) {
    console.error("Admin list users error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update user balance manually
router.put("/users/:id/balance", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { balance } = req.body;

    if (typeof balance !== "number" || balance < 0) {
      return res.status(400).json({ error: "Invalid balance value" });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { balance }
    });

    // Log transaction
    await prisma.transaction.create({
      data: {
        userId: id,
        amount: balance,
        type: "WELCOME_BONUS", // Admin adjust logged as WELCOME_BONUS or similar
        balanceAfter: balance
      }
    });

    res.json({ message: "Balance updated successfully", balance: updatedUser.balance });
  } catch (error: any) {
    console.error("Admin update balance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// SPORTS MANAGEMENT
// Create a new Sport
router.post("/sports", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, slug, icon } = req.body;
    if (!name || !slug || !icon) {
      return res.status(400).json({ error: "Name, Slug, and Icon are required" });
    }

    const sport = await prisma.sport.create({
      data: { name, slug, icon }
    });

    res.status(201).json({ sport });
  } catch (error: any) {
    console.error("Admin create sport error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Toggle sport active state
router.put("/sports/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const sport = await prisma.sport.update({
      where: { id },
      data: { isActive }
    });

    res.json({ sport });
  } catch (error: any) {
    console.error("Admin toggle sport error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// EVENTS MANAGEMENT
// Create a new Match/Event (along with default markets and outcomes)
router.post("/events", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sportId, homeTeam, awayTeam, startTime } = req.body;

    if (!sportId || !homeTeam || !awayTeam || !startTime) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const startDateTime = new Date(startTime);

    // Create Event
    const event = await prisma.$transaction(async (tx) => {
      const newEvent = await tx.event.create({
        data: {
          sportId,
          homeTeam,
          awayTeam,
          startTime: startDateTime,
          status: "UPCOMING"
        },
        include: { sport: true }
      });

      // 1. Create MATCH WINNER Market
      const matchWinnerMarket = await tx.market.create({
        data: {
          eventId: newEvent.id,
          name: "Match Winner",
          type: "MATCH_WINNER"
        }
      });

      await tx.outcome.createMany({
        data: [
          { marketId: matchWinnerMarket.id, name: homeTeam, odds: 2.10 },
          { marketId: matchWinnerMarket.id, name: "Draw", odds: 3.20 },
          { marketId: matchWinnerMarket.id, name: awayTeam, odds: 2.50 }
        ]
      });

      // 2. Create Over/Under 2.5 Market
      const overUnderMarket = await tx.market.create({
        data: {
          eventId: newEvent.id,
          name: "Over/Under 2.5 Goals",
          type: "OVER_UNDER"
        }
      });

      await tx.outcome.createMany({
        data: [
          { marketId: overUnderMarket.id, name: "Over 2.5 Goals", odds: 1.85, overUnderValue: 2.5 },
          { marketId: overUnderMarket.id, name: "Under 2.5 Goals", odds: 1.95, overUnderValue: 2.5 }
        ]
      });

      // 3. Create BTTS Market
      const bttsMarket = await tx.market.create({
        data: {
          eventId: newEvent.id,
          name: "Both Teams To Score",
          type: "BTTS"
        }
      });

      await tx.outcome.createMany({
        data: [
          { marketId: bttsMarket.id, name: "Yes", odds: 1.90 },
          { marketId: bttsMarket.id, name: "No", odds: 1.90 }
        ]
      });

      return newEvent;
    });

    res.status(201).json({ event });
  } catch (error: any) {
    console.error("Admin create event error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update event score manually
router.put("/events/:id/score", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { scoreHome, scoreAway } = req.body;

    if (typeof scoreHome !== "number" || typeof scoreAway !== "number") {
      return res.status(400).json({ error: "Scores must be numeric values" });
    }

    const event = await prisma.event.update({
      where: { id },
      data: { scoreHome, scoreAway }
    });

    // Retrieve Socket server from request app context if passed (or we can broadcast directly via a global trigger)
    const io = req.app.get("socketio");
    if (io) {
      io.emit("event_update", {
        eventId: id,
        scoreHome,
        scoreAway
      });
    }

    res.json({ event });
  } catch (error: any) {
    console.error("Admin update score error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update outcome odds manually
router.put("/outcomes/:id/odds", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { odds } = req.body;

    if (typeof odds !== "number" || odds < 1.01) {
      return res.status(400).json({ error: "Odds must be a number greater than 1.01" });
    }

    const outcome = await prisma.outcome.update({
      where: { id },
      data: { odds }
    });

    const io = req.app.get("socketio");
    if (io) {
      io.emit("odds_update", {
        outcomeId: id,
        odds
      });
    }

    res.json({ outcome });
  } catch (error: any) {
    console.error("Admin update odds error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// BANNERS MANAGEMENT
// Create Banner
router.post("/banners", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { imageUrl, linkUrl, title } = req.body;
    if (!imageUrl || !title) {
      return res.status(400).json({ error: "Image URL and Title are required" });
    }

    const banner = await prisma.banner.create({
      data: { imageUrl, linkUrl, title }
    });

    res.status(201).json({ banner });
  } catch (error: any) {
    console.error("Admin create banner error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete Banner
router.delete("/banners/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.banner.delete({ where: { id } });
    res.json({ message: "Banner deleted successfully" });
  } catch (error: any) {
    console.error("Admin delete banner error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// ANNOUNCEMENTS MANAGEMENT
// Create Announcement
router.post("/announcements", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: "Title and Content are required" });
    }

    const announcement = await prisma.announcement.create({
      data: { title, content }
    });

    res.status(201).json({ announcement });
  } catch (error: any) {
    console.error("Admin create announcement error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete Announcement
router.delete("/announcements/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.announcement.delete({ where: { id } });
    res.json({ message: "Announcement deleted successfully" });
  } catch (error: any) {
    console.error("Admin delete announcement error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
