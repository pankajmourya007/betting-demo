"use client";

import { useEffect, useState } from "react";
import { Sparkles, TrendingUp, Trophy } from "lucide-react";

interface FeedItem {
  id: string;
  username: string;
  amount: number;
  sport: string;
  isWin: boolean;
  time: string;
}

const SPORTS_POOL = ["Football", "Cricket", "Basketball", "Tennis", "Esports", "Horse Racing", "Greyhound Racing"];
const USERS_POOL = [
  "bet_master", "cricket_king", "lakers_fan", "derby_pro", "gamer_boy", "goodwin_fan", "lucky_strike",
  "coin_collector", "goal_getter", "wicket_keeper", "csgo_champ", "ace_server", "red_rum", "dog_whisperer"
];

export default function WinnerFeed() {
  const [feed, setFeed] = useState<FeedItem[]>([]);

  useEffect(() => {
    // Generate initial items
    const initialFeed: FeedItem[] = Array.from({ length: 4 }).map((_, idx) => generateRandomFeedItem(idx.toString()));
    setFeed(initialFeed);

    // Periodically add new items
    const interval = setInterval(() => {
      setFeed((prev) => {
        const newItem = generateRandomFeedItem(Date.now().toString());
        // Keep last 5 items
        return [newItem, ...prev.slice(0, 4)];
      });
    }, 9000);

    return () => clearInterval(interval);
  }, []);

  const generateRandomFeedItem = (id: string): FeedItem => {
    const username = USERS_POOL[Math.floor(Math.random() * USERS_POOL.length)];
    const sport = SPORTS_POOL[Math.floor(Math.random() * SPORTS_POOL.length)];
    const isWin = Math.random() > 0.45; // 55% wins, 45% placements
    const amount = isWin 
      ? Math.floor(Math.random() * 45000) + 1500
      : Math.floor(Math.random() * 10000) + 500;

    return {
      id,
      username: username.replace(/(?<=.{2}).(?=.{2})/g, "*"), // Mask middle characters e.g. be***er
      amount,
      sport,
      isWin,
      time: "Just now"
    };
  };

  return (
    <div className="w-full lg:w-80 bg-bg-sidebar border-l border-brand-border flex flex-col p-4 shrink-0 hidden lg:flex">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-4 h-4 text-[#ffaa00]" />
        <h3 className="text-white text-xs font-black uppercase tracking-wider">
          Live Winners Feed
        </h3>
      </div>

      <div className="space-y-3 overflow-y-auto">
        {feed.map((item) => (
          <div
            key={item.id}
            className={`border rounded-lg p-3 transition duration-500 animate-fade-in ${
              item.isWin
                ? "bg-[#00ff87]/5 border-[#00ff87]/15 hover:border-[#00ff87]/30"
                : "bg-bg-card border-brand-border hover:border-brand-border/80"
            }`}
          >
            <div className="flex justify-between items-start gap-2 mb-1.5">
              <span className="text-white text-xs font-bold font-mono">
                @{item.username}
              </span>
              <span className="text-[10px] text-text-muted">
                {item.time}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1.5">
                {item.isWin ? (
                  <Sparkles className="w-3.5 h-3.5 text-[#00ff87] shrink-0" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5 text-[#ffaa00] shrink-0" />
                )}
                <span className="text-text-normal text-xs font-medium">
                  {item.isWin ? "Won on " : "Placed bet on "}
                  <strong className="text-white">{item.sport}</strong>
                </span>
              </div>
              <span className={`text-xs font-extrabold ${item.isWin ? "text-[#00ff87]" : "text-text-normal"}`}>
                {item.isWin ? "+" : ""}
                {item.amount.toLocaleString()} 🪙
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Trust notice */}
      <div className="mt-auto bg-bg-card/40 border border-brand-border/40 rounded-lg p-3 text-center">
        <span className="text-[9px] uppercase tracking-widest text-[#00ff87] font-bold block mb-1">
          Simulated Sportsbook
        </span>
        <p className="text-[10px] text-text-muted leading-relaxed">
          Platform statistics are live simulated and for demonstration purposes only.
        </p>
      </div>
    </div>
  );
}
