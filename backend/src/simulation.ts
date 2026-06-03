import prisma from "./db";
import { Server } from "socket.io";

export function startSimulation(io: Server) {
  console.log("Starting Goodwin sports simulation engine...");

  // Run simulation tick every 5 seconds
  const intervalId = setInterval(async () => {
    try {
      await handleSimulationTick(io);
    } catch (error) {
      console.error("Error in simulation tick:", error);
    }
  }, 5000);

  return () => clearInterval(intervalId);
}

async function handleSimulationTick(io: Server) {
  // 1. Find all active/upcoming events to process
  const now = new Date();
  
  // Start upcoming matches whose startTime has arrived
  const upcomingEvents = await prisma.event.findMany({
    where: {
      status: "UPCOMING",
      startTime: { lte: now }
    },
    include: { sport: true }
  });

  for (const event of upcomingEvents) {
    await prisma.event.update({
      where: { id: event.id },
      data: { status: "LIVE", timeElapsed: 0 }
    });
    console.log(`Event started: ${event.homeTeam} vs ${event.awayTeam} (${event.sport.name})`);
    
    // Broadcast status change
    io.emit("event_started", { eventId: event.id });
  }

  // 2. Process all LIVE matches
  const liveEvents = await prisma.event.findMany({
    where: { status: "LIVE" },
    include: {
      sport: true,
      markets: {
        include: { outcomes: true }
      }
    }
  });

  for (const event of liveEvents) {
    const sportSlug = event.sport.slug;
    let maxTime = 90; // Default (football)
    let scoreChance = 0.05; // 5% chance of score change per tick

    switch (sportSlug) {
      case "football":
        maxTime = 90;
        scoreChance = 0.08;
        break;
      case "basketball":
        maxTime = 48;
        scoreChance = 0.85; // High chance of scoring points
        break;
      case "cricket":
        maxTime = 40; // 40 overs total
        scoreChance = 0.60;
        break;
      case "tennis":
        maxTime = 3; // Best of 3 sets
        scoreChance = 0.15;
        break;
      case "volleyball":
        maxTime = 5; // Best of 5 sets
        scoreChance = 0.20;
        break;
      case "esports":
        maxTime = 30; // CS2 rounds or LOL match minutes
        scoreChance = 0.25;
        break;
      case "horse-racing":
        maxTime = 12; // 12 furlongs/ticks
        scoreChance = 0; // No score
        break;
      case "greyhound-racing":
        maxTime = 10;
        scoreChance = 0; // No score
        break;
    }

    const nextTimeElapsed = event.timeElapsed + 1;
    const isCompleted = nextTimeElapsed >= maxTime;

    // Simulate score updates
    let nextScoreHome = event.scoreHome;
    let nextScoreAway = event.scoreAway;

    if (!isCompleted && scoreChance > 0 && Math.random() < scoreChance) {
      if (sportSlug === "basketball") {
        // Add 2 or 3 points
        const points = Math.random() > 0.5 ? 2 : 3;
        if (Math.random() > 0.5) {
          nextScoreHome += points;
        } else {
          nextScoreAway += points;
        }
      } else if (sportSlug === "cricket") {
        // Add runs (1 to 6)
        const runs = Math.floor(Math.random() * 6) + 1;
        if (Math.random() > 0.5) {
          nextScoreHome += runs;
        } else {
          nextScoreAway += runs;
        }
      } else if (sportSlug === "tennis" || sportSlug === "volleyball") {
        // Sets or game wins
        if (Math.random() > 0.5) {
          nextScoreHome += 1;
        } else {
          nextScoreAway += 1;
        }
      } else {
        // Football, Esports - standard 1 point increment
        if (Math.random() > 0.5) {
          nextScoreHome += 1;
        } else {
          nextScoreAway += 1;
        }
      }
    }

    if (isCompleted) {
      // Complete match and settle bets
      await settleEvent(event, nextScoreHome, nextScoreAway, io);
    } else {
      // Update match stats and fluctuate odds
      await prisma.event.update({
        where: { id: event.id },
        data: {
          timeElapsed: nextTimeElapsed,
          scoreHome: nextScoreHome,
          scoreAway: nextScoreAway
        }
      });

      // Update outcomes odds for the event
      for (const market of event.markets) {
        if (market.status !== "OPEN") continue;

        for (const outcome of market.outcomes) {
          if (outcome.status !== "OPEN") continue;

          // Random odds fluctuation
          let fluctuation = 1 + (Math.random() * 0.16 - 0.08); // -8% to +8%
          
          // Apply sport-specific adjustments based on scoring
          if (market.type === "MATCH_WINNER") {
            if (outcome.name.includes("Home") || outcome.name === event.homeTeam) {
              if (nextScoreHome > event.scoreHome) fluctuation *= 0.85; // drop odds since scoring
              if (nextScoreAway > event.scoreAway) fluctuation *= 1.15; // rise odds since opponent scored
            } else if (outcome.name.includes("Away") || outcome.name === event.awayTeam) {
              if (nextScoreAway > event.scoreAway) fluctuation *= 0.85;
              if (nextScoreHome > event.scoreHome) fluctuation *= 1.15;
            }
          }

          let newOdds = parseFloat((outcome.odds * fluctuation).toFixed(2));
          if (newOdds < 1.01) newOdds = 1.01;
          if (newOdds > 100.0) newOdds = 100.0;

          await prisma.outcome.update({
            where: { id: outcome.id },
            data: { odds: newOdds }
          });
        }
      }

      // Broadcast update
      io.emit("event_update", {
        eventId: event.id,
        timeElapsed: nextTimeElapsed,
        scoreHome: nextScoreHome,
        scoreAway: nextScoreAway
      });
    }
  }
}

async function settleEvent(event: any, finalHomeScore: number, finalAwayScore: number, io: Server) {
  console.log(`Settling Event: ${event.homeTeam} vs ${event.awayTeam} (Final Score: ${finalHomeScore}-${finalAwayScore})`);

  // Update event status to COMPLETED
  await prisma.event.update({
    where: { id: event.id },
    data: {
      status: "COMPLETED",
      scoreHome: finalHomeScore,
      scoreAway: finalAwayScore
    }
  });

  const sportSlug = event.sport.slug;

  // Settle markets and outcomes
  const markets = await prisma.market.findMany({
    where: { eventId: event.id },
    include: { outcomes: true }
  });

  for (const market of markets) {
    let winningOutcomeId = "";
    
    if (sportSlug === "horse-racing" || sportSlug === "greyhound-racing") {
      // Choose a random winner from outcomes
      if (market.outcomes.length > 0) {
        const randomIndex = Math.floor(Math.random() * market.outcomes.length);
        winningOutcomeId = market.outcomes[randomIndex].id;
      }
    }

    for (const outcome of market.outcomes) {
      let isWon = false;

      if (sportSlug === "horse-racing" || sportSlug === "greyhound-racing") {
        isWon = outcome.id === winningOutcomeId;
      } else {
        // Standard sports outcome determination
        const name = outcome.name.toLowerCase();
        
        if (market.type === "MATCH_WINNER") {
          const isHomeWin = finalHomeScore > finalAwayScore;
          const isAwayWin = finalAwayScore > finalHomeScore;
          const isDraw = finalHomeScore === finalAwayScore;

          if (name.includes("home") || name === event.homeTeam.toLowerCase()) {
            isWon = isHomeWin;
          } else if (name.includes("away") || name === event.awayTeam.toLowerCase()) {
            isWon = isAwayWin;
          } else if (name.includes("draw")) {
            isWon = isDraw;
          }
        } else if (market.type === "OVER_UNDER") {
          const total = finalHomeScore + finalAwayScore;
          const limit = outcome.overUnderValue || 2.5;
          if (name.includes("over")) {
            isWon = total > limit;
          } else if (name.includes("under")) {
            isWon = total < limit;
          }
        } else if (market.type === "BTTS") {
          const bothScored = finalHomeScore > 0 && finalAwayScore > 0;
          if (name === "yes") {
            isWon = bothScored;
          } else if (name === "no") {
            isWon = !bothScored;
          }
        } else if (market.type === "HANDICAP") {
          const hValue = outcome.handicapValue || 0;
          // E.g. Home (-1.5) means home score + (-1.5) vs away score
          if (name.includes("home") || name === event.homeTeam.toLowerCase()) {
            isWon = (finalHomeScore + hValue) > finalAwayScore;
          } else if (name.includes("away") || name === event.awayTeam.toLowerCase()) {
            isWon = (finalAwayScore + hValue) > finalHomeScore;
          }
        } else {
          // Custom / default fallback
          isWon = Math.random() > 0.5;
        }
      }

      const outcomeStatus = isWon ? "WON" : "LOST";
      
      await prisma.outcome.update({
        where: { id: outcome.id },
        data: { status: outcomeStatus }
      });

      // Settle pending bets on this outcome
      const pendingBets = await prisma.bet.findMany({
        where: {
          outcomeId: outcome.id,
          status: "PENDING"
        }
      });

      for (const bet of pendingBets) {
        const betStatus = isWon ? "WON" : "LOST";
        const returnAmount = isWon ? bet.potentialReturn : 0;

        await prisma.$transaction(async (tx) => {
          // Update bet status
          await tx.bet.update({
            where: { id: bet.id },
            data: { status: betStatus }
          });

          if (isWon) {
            // Update user balance
            const user = await tx.user.update({
              where: { id: bet.userId },
              data: { balance: { increment: returnAmount } }
            });

            // Create winning transaction
            await tx.transaction.create({
              data: {
                userId: bet.userId,
                amount: returnAmount,
                type: "BET_WIN",
                balanceAfter: user.balance,
                referenceId: bet.id
              }
            });

            // Notify user of win via socket
            io.emit(`wallet_update_${bet.userId}`, {
              balance: user.balance,
              message: `Bet won! +${returnAmount.toFixed(2)} coins.`
            });
          } else {
            // Bet lost - balance is already deducted at placement. Just record transaction if desired.
            const user = await tx.user.findUnique({ where: { id: bet.userId } });
            if (user) {
              await tx.transaction.create({
                data: {
                  userId: bet.userId,
                  amount: -bet.stake,
                  type: "BET_LOSE",
                  balanceAfter: user.balance,
                  referenceId: bet.id
                }
              });
            }
          }
        });
      }
    }
  }

  // Broadcast event completion
  io.emit("event_completed", { eventId: event.id });
}
