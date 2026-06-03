"use client";

import { useEffect, useState } from "react";
import { useStore } from "../store/useStore";
import { API_URL } from "../config";
import * as Icons from "lucide-react";

// Helper to dynamic-render lucide-react icons based on DB string
function SportIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as any)[name];
  if (!IconComponent) {
    return <Icons.Activity className={className} />;
  }
  return <IconComponent className={className} />;
}

export default function SportsSidebar() {
  const { activeSportId, setActiveSportId } = useStore();
  const [sports, setSports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch active sports
  useEffect(() => {
    fetch(`${API_URL}/sports`)
      .then((res) => res.json())
      .then((data) => {
        if (data.sports) {
          setSports(data.sports);
        }
      })
      .catch((err) => console.error("Error loading sports sidebar:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <aside className="w-full md:w-64 bg-bg-sidebar border-r border-brand-border flex flex-col p-4 shrink-0">
      <div className="mb-4">
        <h3 className="text-white text-xs font-black uppercase tracking-wider text-text-muted mb-2 px-2">
          Available Sports
        </h3>
        
        <button
          onClick={() => setActiveSportId(null)}
          className={`w-full flex items-center justify-between py-2 px-3 rounded-lg text-sm font-semibold transition cursor-pointer ${
            activeSportId === null
              ? "bg-[#00ff87]/10 text-[#00ff87] border-l-2 border-[#00ff87]"
              : "text-text-normal hover:bg-bg-card hover:text-white"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Icons.Globe className="w-4 h-4" />
            <span>All Sports</span>
          </div>
        </button>
      </div>

      <div className="space-y-1.5 overflow-y-auto pr-1">
        {loading ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-9 bg-bg-card/40 rounded-lg animate-pulse"></div>
            ))}
          </div>
        ) : (
          sports.map((sport) => {
            const count = sport._count?.events || 0;
            const isSelected = activeSportId === sport.id;

            return (
              <button
                key={sport.id}
                onClick={() => setActiveSportId(sport.id)}
                className={`w-full flex items-center justify-between py-2 px-3 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  isSelected
                    ? "bg-[#00ff87]/10 text-[#00ff87] border-l-2 border-[#00ff87]"
                    : "text-text-normal hover:bg-bg-card hover:text-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <SportIcon name={sport.icon} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{sport.name}</span>
                </div>
                {count > 0 && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isSelected ? "bg-[#00ff87] text-bg-main" : "bg-bg-card text-text-normal border border-brand-border"
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Quick guide card at bottom */}
      <div className="mt-auto pt-6 border-t border-brand-border/40 hidden md:block">
        <div className="bg-bg-card/50 border border-brand-border/40 rounded-lg p-3">
          <span className="text-[10px] uppercase font-black tracking-widest text-[#ffaa00] block mb-1">
            Simulated Betting
          </span>
          <p className="text-[11px] text-text-muted leading-relaxed">
            All stakes and odds are purely virtual. Matches run on a high-speed simulated time loop.
          </p>
        </div>
      </div>
    </aside>
  );
}
