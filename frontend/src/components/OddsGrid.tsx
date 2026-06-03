"use client";

import { useEffect, useState, useRef } from "react";
import { useStore } from "../store/useStore";
import { API_URL } from "../config";
import { Clock, Play, ChevronDown, ChevronUp, AlertCircle, RefreshCw } from "lucide-react";

interface OddsGridProps {
  sportId: string | null;
}

export default function OddsGrid({ sportId }: OddsGridProps) {
  const { addToBetSlip, betSlip, socket } = useStore();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"LIVE" | "UPCOMING">("LIVE");
  const [expandedEvents, setExpandedEvents] = useState<{ [id: string]: boolean }>({});
  
  // Track previous odds to flash green/red on changes
  const [prevOdds, setPrevOdds] = useState<{ [outcomeId: string]: number }>({});
  const [flashStates, setFlashStates] = useState<{ [outcomeId: string]: "up" | "down" | null }>({});

  const eventsRef = useRef(events);
  eventsRef.current = events;

  const fetchEvents = () => {
    setLoading(true);
    let url = `${API_URL}/events`;
    if (sportId) {
      url += `?sportId=${sportId}`;
    }

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.events) {
          setEvents(data.events);
          
          // Seed initial previous odds map
          const initialOdds: { [id: string]: number } = {};
          data.events.forEach((ev: any) => {
            ev.markets.forEach((m: any) => {
              m.outcomes.forEach((o: any) => {
                initialOdds[o.id] = o.odds;
              });
            });
          });
          setPrevOdds(initialOdds);
        }
      })
      .catch((err) => console.error("Error loading events:", err))
      .finally(() => setLoading(false));
  };

  // Initial load and sport change hook
  useEffect(() => {
    fetchEvents();
  }, [sportId]);

  // Hook into live Socket.IO events for updates
  useEffect(() => {
    if (!socket) return;

    // Handle score/elapsed updates
    const handleEventUpdate = (data: { eventId: string; timeElapsed?: number; scoreHome?: number; scoreAway?: number }) => {
      setEvents((prevEvents) =>
        prevEvents.map((ev) => {
          if (ev.id === data.eventId) {
            return {
              ...ev,
              timeElapsed: data.timeElapsed !== undefined ? data.timeElapsed : ev.timeElapsed,
              scoreHome: data.scoreHome !== undefined ? data.scoreHome : ev.scoreHome,
              scoreAway: data.scoreAway !== undefined ? data.scoreAway : ev.scoreAway
            };
          }
          return ev;
        })
      );
    };

    // Handle odds changes (fluctuations)
    const handleOddsUpdate = (data: { outcomeId: string; odds: number }) => {
      setEvents((prevEvents) => {
        let updated = false;
        const newEvents = prevEvents.map((ev) => {
          const newMarkets = ev.markets.map((m: any) => {
            const newOutcomes = m.outcomes.map((o: any) => {
              if (o.id === data.outcomeId) {
                updated = true;
                
                // Compare with previous odds
                const currentPrev = prevOdds[o.id] || o.odds;
                if (data.odds > currentPrev) {
                  triggerFlash(o.id, "up");
                } else if (data.odds < currentPrev) {
                  triggerFlash(o.id, "down");
                }

                // Update prev odds
                setPrevOdds((prev) => ({ ...prev, [o.id]: data.odds }));

                return { ...o, odds: data.odds };
              }
              return o;
            });
            return { ...m, outcomes: newOutcomes };
          });
          return { ...ev, markets: newMarkets };
        });

        return updated ? newEvents : prevEvents;
      });
    };

    const handleEventStarted = () => {
      // Re-fetch since statuses shifted
      fetchEvents();
    };

    const handleEventCompleted = () => {
      // Re-fetch to clear completed events out of view
      fetchEvents();
    };

    socket.on("event_update", handleEventUpdate);
    socket.on("odds_update", handleOddsUpdate);
    socket.on("event_started", handleEventStarted);
    socket.on("event_completed", handleEventCompleted);

    return () => {
      socket.off("event_update", handleEventUpdate);
      socket.off("odds_update", handleOddsUpdate);
      socket.off("event_started", handleEventStarted);
      socket.off("event_completed", handleEventCompleted);
    };
  }, [socket, prevOdds]);

  const triggerFlash = (outcomeId: string, direction: "up" | "down") => {
    setFlashStates((prev) => ({ ...prev, [outcomeId]: direction }));
    // Clear flash class after animation completes
    setTimeout(() => {
      setFlashStates((prev) => ({ ...prev, [outcomeId]: null }));
    }, 1500);
  };

  const toggleExpand = (eventId: string) => {
    setExpandedEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId]
    }));
  };

  // Filter events by tab
  const filteredEvents = events.filter((ev) => ev.status === tab);

  const handleOddsClick = (event: any, market: any, outcome: any) => {
    if (outcome.status !== "OPEN" || market.status !== "OPEN") return;

    addToBetSlip({
      outcomeId: outcome.id,
      outcomeName: outcome.name,
      odds: outcome.odds,
      marketId: market.id,
      marketName: market.name,
      eventId: event.id,
      homeTeam: event.homeTeam,
      awayTeam: event.awayTeam,
      sportSlug: event.sport.slug
    });
  };

  return (
    <div className="flex-1 bg-bg-main p-4 md:p-6 overflow-y-auto">
      {/* 1. Header and Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-white text-xl md:text-2xl font-black uppercase tracking-tight">
            Live Matches Board
          </h2>
          <p className="text-text-muted text-xs">
            Realtime updating simulated sports events
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-bg-card border border-brand-border p-1 rounded-lg">
          <button
            onClick={() => setTab("LIVE")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              tab === "LIVE"
                ? "bg-[#00ff87]/15 text-[#00ff87] font-black"
                : "text-text-normal hover:text-white"
            }`}
          >
            <Play className={`w-3.5 h-3.5 ${tab === "LIVE" ? "text-[#00ff87] animate-pulse-live" : ""}`} />
            Live Now
          </button>
          <button
            onClick={() => setTab("UPCOMING")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              tab === "UPCOMING"
                ? "bg-[#00ff87]/15 text-[#00ff87] font-black"
                : "text-text-normal hover:text-white"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Upcoming
          </button>
        </div>
      </div>

      {/* 2. Grid Content */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-bg-card rounded-xl border border-brand-border/40 animate-pulse"></div>
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 px-4 bg-bg-card border border-brand-border rounded-xl">
          <AlertCircle className="w-8 h-8 text-text-muted mb-2" />
          <h3 className="text-white font-bold text-sm">No Events Found</h3>
          <p className="text-text-muted text-xs text-center mt-0.5">
            There are currently no {tab.toLowerCase()} events listed in this category.
          </p>
          <button
            onClick={fetchEvents}
            className="mt-4 flex items-center gap-1.5 bg-bg-main hover:bg-brand-border border border-brand-border text-white text-xs font-bold py-1.5 px-3 rounded-lg transition cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((event) => {
            // Find Match Winner Market (which we show on dashboard summary)
            const matchWinnerMarket = event.markets.find((m: any) => m.type === "MATCH_WINNER");
            const otherMarketsCount = event.markets.length - 1;
            const isExpanded = !!expandedEvents[event.id];

            return (
              <div
                key={event.id}
                className="bg-bg-card border border-brand-border/80 hover:border-brand-border/100 rounded-xl overflow-hidden shadow-lg transition duration-200"
              >
                {/* Event Row Header info */}
                <div className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  {/* Left Side: Team Names & Score info */}
                  <div className="flex items-center gap-4 w-full md:w-auto">
                    {/* Sport Badge + Clock / Time Elapsed */}
                    <div className="flex flex-col items-center justify-center shrink-0 w-12 h-12 bg-bg-sidebar border border-brand-border rounded-lg text-center">
                      {event.status === "LIVE" ? (
                        <>
                          <span className="text-[10px] text-red-500 font-extrabold uppercase animate-pulse-live">
                            Live
                          </span>
                          <span className="text-white text-xs font-mono font-bold">
                            {event.timeElapsed}'
                          </span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 text-[#ffaa00]" />
                          <span className="text-[8px] text-text-muted font-bold mt-1">
                            {new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Team listings */}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] uppercase tracking-wider bg-bg-sidebar border border-brand-border/60 text-[#00ff87] px-1.5 py-0.5 rounded font-bold">
                          {event.sport.name}
                        </span>
                        {event.status === "UPCOMING" && (
                          <span className="text-[9px] text-text-muted font-bold">
                            {new Date(event.startTime).toLocaleDateString([], { month: "short", day: "numeric" })}
                          </span>
                        )}
                      </div>
                      
                      <div className="text-white font-extrabold text-sm md:text-base mt-0.5">
                        {event.homeTeam} <span className="text-text-muted text-xs font-normal mx-1">vs</span> {event.awayTeam}
                      </div>
                    </div>
                  </div>

                  {/* Center/Right Side: Match Winner Outcomes */}
                  <div className="flex items-center justify-between gap-4 w-full md:w-auto border-t border-brand-border/40 pt-3 md:pt-0 md:border-t-0">
                    {/* Real-time score indicator */}
                    {event.status === "LIVE" && (
                      <div className="flex items-center gap-1.5 bg-bg-main border border-brand-border rounded px-2.5 py-1 shrink-0 font-mono">
                        <span className="text-white font-extrabold text-sm">{event.scoreHome}</span>
                        <span className="text-text-muted text-[10px]">:</span>
                        <span className="text-white font-extrabold text-sm">{event.scoreAway}</span>
                      </div>
                    )}

                    {/* Outcomes block */}
                    {matchWinnerMarket && (
                      <div className="flex items-center gap-1.5 flex-1 md:flex-initial">
                        {matchWinnerMarket.outcomes.map((outcome: any) => {
                          const isInSlip = betSlip.some((s) => s.outcomeId === outcome.id);
                          const flash = flashStates[outcome.id];
                          const flashClass = flash === "up" ? "flash-up" : flash === "down" ? "flash-down" : "";

                          return (
                            <button
                              key={outcome.id}
                              disabled={outcome.status !== "OPEN" || matchWinnerMarket.status !== "OPEN"}
                              onClick={() => handleOddsClick(event, matchWinnerMarket, outcome)}
                              className={`flex flex-col items-center justify-center min-w-[70px] md:min-w-[90px] h-11 rounded-lg border transition duration-150 cursor-pointer ${
                                isInSlip
                                  ? "bg-[#00ff87] border-[#00ff87] text-bg-main font-black shadow-md shadow-[#00ff87]/10"
                                  : "bg-bg-sidebar border-brand-border text-white hover:bg-bg-main hover:border-[#00ff87]"
                              } ${flashClass} disabled:opacity-40 disabled:cursor-not-allowed`}
                            >
                              <span className={`text-[8px] uppercase tracking-wider truncate max-w-[65px] ${isInSlip ? "text-bg-main" : "text-text-muted"}`}>
                                {outcome.name.length > 10 ? outcome.name.slice(0, 8) + ".." : outcome.name}
                              </span>
                              <span className="text-xs md:text-sm font-extrabold font-mono mt-0.5">
                                {outcome.status === "OPEN" ? outcome.odds.toFixed(2) : "SUSP"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Sub-row toggle to expand other markets */}
                {otherMarketsCount > 0 && (
                  <div className="bg-bg-sidebar/30 border-t border-brand-border/40 px-4 py-2 flex justify-between items-center text-xs">
                    <button
                      onClick={() => toggleExpand(event.id)}
                      className="text-text-muted hover:text-white flex items-center gap-1 font-bold cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {isExpanded ? "Hide Markets" : `Show More Markets (+${otherMarketsCount})`}
                    </button>
                    
                    <span className="text-[10px] text-text-muted italic">
                      Locked odds apply on placement
                    </span>
                  </div>
                )}

                {/* Expanded Markets Drawers */}
                {isExpanded && (
                  <div className="bg-bg-sidebar/50 border-t border-brand-border/40 p-4 space-y-4 animate-slide-down">
                    {event.markets
                      .filter((m: any) => m.type !== "MATCH_WINNER")
                      .map((market: any) => (
                        <div key={market.id} className="border border-brand-border/60 rounded-lg p-3 bg-bg-main/20">
                          <h4 className="text-white text-xs font-black uppercase tracking-wider mb-2 text-[#ffaa00]">
                            {market.name}
                          </h4>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {market.outcomes.map((outcome: any) => {
                              const isInSlip = betSlip.some((s) => s.outcomeId === outcome.id);
                              const flash = flashStates[outcome.id];
                              const flashClass = flash === "up" ? "flash-up" : flash === "down" ? "flash-down" : "";

                              return (
                                <button
                                  key={outcome.id}
                                  disabled={outcome.status !== "OPEN" || market.status !== "OPEN"}
                                  onClick={() => handleOddsClick(event, market, outcome)}
                                  className={`flex justify-between items-center py-2 px-3 rounded-md border text-xs transition duration-150 cursor-pointer ${
                                    isInSlip
                                      ? "bg-[#00ff87] border-[#00ff87] text-bg-main font-black"
                                      : "bg-bg-card border-brand-border text-white hover:bg-bg-sidebar hover:border-[#00ff87]"
                                  } ${flashClass} disabled:opacity-40 disabled:cursor-not-allowed`}
                                >
                                  <span className="truncate pr-1">{outcome.name}</span>
                                  <span className="font-extrabold font-mono text-[#ffaa00]">
                                    {outcome.status === "OPEN" ? outcome.odds.toFixed(2) : "SUSP"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
