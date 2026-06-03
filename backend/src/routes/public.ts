import { Router, Request, Response } from "express";
import prisma from "../db";

const router = Router();

// Get active sports with event counts
router.get("/sports", async (req: Request, res: Response) => {
  try {
    const sports = await prisma.sport.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: {
            events: {
              where: {
                status: { in: ["LIVE", "UPCOMING"] }
              }
            }
          }
        }
      },
      orderBy: { name: "asc" }
    });
    res.json({ sports });
  } catch (error: any) {
    console.error("Get sports error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get events filtered by sport or status
router.get("/events", async (req: Request, res: Response) => {
  try {
    const { sportId, status } = req.query;

    const whereClause: any = {};
    if (sportId) {
      whereClause.sportId = sportId as string;
    }
    if (status) {
      whereClause.status = status as any;
    } else {
      // Default to returning live and upcoming events
      whereClause.status = { in: ["LIVE", "UPCOMING"] };
    }

    const events = await prisma.event.findMany({
      where: whereClause,
      include: {
        sport: true,
        markets: {
          include: {
            outcomes: {
              orderBy: { name: "asc" }
            }
          }
        }
      },
      orderBy: [
        { status: "desc" }, // LIVE first, then UPCOMING
        { startTime: "asc" }
      ]
    });

    res.json({ events });
  } catch (error: any) {
    console.error("Get events error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get individual event details
router.get("/events/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        sport: true,
        markets: {
          include: {
            outcomes: true
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    res.json({ event });
  } catch (error: any) {
    console.error("Get event details error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get banners
router.get("/banners", async (req: Request, res: Response) => {
  try {
    const banners = await prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" }
    });
    res.json({ banners });
  } catch (error: any) {
    console.error("Get banners error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get announcements
router.get("/announcements", async (req: Request, res: Response) => {
  try {
    const announcements = await prisma.announcement.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" }
    });
    res.json({ announcements });
  } catch (error: any) {
    console.error("Get announcements error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
