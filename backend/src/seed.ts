import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // 1. Clean existing records (optional, but good for idempotent seed)
  await prisma.bet.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.outcome.deleteMany({});
  await prisma.market.deleteMany({});
  await prisma.event.deleteMany({});
  await prisma.sport.deleteMany({});
  await prisma.banner.deleteMany({});
  await prisma.announcement.deleteMany({});

  // 2. Create Admin User
  const adminPasswordHash = await bcrypt.hash("adminpassword", 10);
  const admin = await prisma.user.create({
    data: {
      username: "admin",
      email: "admin@goodwin.com",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      balance: 100000.0
    }
  });

  await prisma.transaction.create({
    data: {
      userId: admin.id,
      amount: 100000.0,
      type: "WELCOME_BONUS",
      balanceAfter: 100000.0
    }
  });

  // Create Standard User for Testing
  const userPasswordHash = await bcrypt.hash("userpassword", 10);
  const testUser = await prisma.user.create({
    data: {
      username: "goodwin_user",
      email: "user@goodwin.com",
      passwordHash: userPasswordHash,
      role: "USER",
      balance: 100000.0
    }
  });

  await prisma.transaction.create({
    data: {
      userId: testUser.id,
      amount: 100000.0,
      type: "WELCOME_BONUS",
      balanceAfter: 100000.0
    }
  });

  console.log("Created admin and standard test user.");

  // 3. Create Sports
  const sportsData = [
    { name: "Cricket", slug: "cricket", icon: "Trophy" },
    { name: "Football", slug: "football", icon: "Goal" },
    { name: "Tennis", slug: "tennis", icon: "Target" },
    { name: "Basketball", slug: "basketball", icon: "Dribbble" },
    { name: "Volleyball", slug: "volleyball", icon: "Flame" },
    { name: "Horse Racing", slug: "horse-racing", icon: "Milestone" },
    { name: "Greyhound Racing", slug: "greyhound-racing", icon: "Sparkles" },
    { name: "Esports", slug: "esports", icon: "Gamepad2" }
  ];

  const sportsMap: { [slug: string]: string } = {};

  for (const s of sportsData) {
    const createdSport = await prisma.sport.create({
      data: s
    });
    sportsMap[s.slug] = createdSport.id;
  }
  console.log("Sports seeded.");

  // 4. Create Banners
  await prisma.banner.createMany({
    data: [
      {
        imageUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=1200&auto=format&fit=crop",
        title: "Welcome Bonus: Get 100k Virtual Coins Free!",
        linkUrl: "/dashboard"
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1540747737956-3787233e5ad0?q=80&w=1200&auto=format&fit=crop",
        title: "IPL T20 Live: Exclusive Virtual Odds Simulation",
        linkUrl: "/"
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1518063319789-7217e6706b04?q=80&w=1200&auto=format&fit=crop",
        title: "Premier League Live Match Day Simulation",
        linkUrl: "/"
      }
    ]
  });
  console.log("Banners seeded.");

  // 5. Create Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: "Virtual Currency Only",
        content: "GoodWin Clone is strictly a virtual simulation platform. No real-money is used or requested."
      },
      {
        title: "Instant Settle Engine",
        content: "Our Live simulation automatically updates match events, adjusts outcomes, and credits your winning slips instantly!"
      }
    ]
  });
  console.log("Announcements seeded.");

  // 6. Create Matches
  // Let's create helper to make matches
  const addMatch = async (
    sportSlug: string,
    homeTeam: string,
    awayTeam: string,
    status: "LIVE" | "UPCOMING",
    scoreHome = 0,
    scoreAway = 0,
    timeElapsed = 0,
    timeOffsetHours = 0
  ) => {
    const sportId = sportsMap[sportSlug];
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + timeOffsetHours);

    const event = await prisma.event.create({
      data: {
        sportId,
        homeTeam,
        awayTeam,
        status,
        startTime,
        scoreHome,
        scoreAway,
        timeElapsed
      }
    });

    if (sportSlug === "horse-racing" || sportSlug === "greyhound-racing") {
      // Racing Winner Market
      const market = await prisma.market.create({
        data: {
          eventId: event.id,
          name: "Winner",
          type: "MATCH_WINNER"
        }
      });

      const runners = sportSlug === "horse-racing" 
        ? ["Thunder Bolt", "Golden Fleece", "Shadow Runner", "Blue Lagoon", "Star Burst"]
        : ["Fast Flyer", "Quick Strike", "Bulletproof", "Stormy Run", "Silent Echo"];

      const outcomes = runners.map((name, i) => ({
        marketId: market.id,
        name,
        odds: parseFloat((2.5 + i * 1.2 + Math.random()).toFixed(2))
      }));

      await prisma.outcome.createMany({ data: outcomes });
    } else {
      // Standard Markets
      // Market 1: Match Winner
      const matchWinnerMarket = await prisma.market.create({
        data: {
          eventId: event.id,
          name: "Match Winner",
          type: "MATCH_WINNER"
        }
      });

      await prisma.outcome.createMany({
        data: [
          { marketId: matchWinnerMarket.id, name: homeTeam, odds: 1.95 },
          { marketId: matchWinnerMarket.id, name: "Draw", odds: 3.40 },
          { marketId: matchWinnerMarket.id, name: awayTeam, odds: 2.65 }
        ]
      });

      // Market 2: Over/Under 2.5 (or higher for basketball/cricket)
      let ouLimit = 2.5;
      let ouLabel = "2.5";
      if (sportSlug === "basketball") { ouLimit = 210.5; ouLabel = "210.5"; }
      if (sportSlug === "cricket") { ouLimit = 320.5; ouLabel = "320.5"; }

      const overUnderMarket = await prisma.market.create({
        data: {
          eventId: event.id,
          name: `Over/Under ${ouLabel}`,
          type: "OVER_UNDER"
        }
      });

      await prisma.outcome.createMany({
        data: [
          { marketId: overUnderMarket.id, name: `Over ${ouLabel}`, odds: 1.90, overUnderValue: ouLimit },
          { marketId: overUnderMarket.id, name: `Under ${ouLabel}`, odds: 1.90, overUnderValue: ouLimit }
        ]
      });

      // Market 3: Both Teams To Score (if football/esports)
      if (sportSlug === "football" || sportSlug === "esports") {
        const bttsMarket = await prisma.market.create({
          data: {
            eventId: event.id,
            name: "Both Teams To Score",
            type: "BTTS"
          }
        });

        await prisma.outcome.createMany({
          data: [
            { marketId: bttsMarket.id, name: "Yes", odds: 1.80 },
            { marketId: bttsMarket.id, name: "No", odds: 2.00 }
          ]
        });
      }
    }
  };

  // Seed LIVE and UPCOMING Matches
  // Football
  await addMatch("football", "Manchester United", "Manchester City", "LIVE", 1, 1, 32);
  await addMatch("football", "Real Madrid", "Barcelona", "UPCOMING", 0, 0, 0, 2);

  // Cricket
  await addMatch("cricket", "India", "Australia", "LIVE", 145, 142, 16);
  await addMatch("cricket", "England", "South Africa", "UPCOMING", 0, 0, 0, 5);

  // Basketball
  await addMatch("basketball", "LA Lakers", "Boston Celtics", "LIVE", 82, 85, 34);

  // Tennis
  await addMatch("tennis", "Novak Djokovic", "Rafael Nadal", "LIVE", 1, 1, 1);

  // Volleyball
  await addMatch("volleyball", "Poland", "Italy", "LIVE", 2, 1, 3);

  // Horse Racing
  await addMatch("horse-racing", "Royal Ascot", "Derby", "LIVE", 0, 0, 2);

  // Greyhound Racing
  await addMatch("greyhound-racing", "Melbourne Derby", "Classic", "LIVE", 0, 0, 4);

  // Esports
  await addMatch("esports", "Natus Vincere", "FaZe Clan", "LIVE", 10, 8, 18);

  console.log("Events and markets seeded.");
  console.log("Seeding complete successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
