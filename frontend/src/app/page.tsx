"use client";

import { useEffect, useState } from "react";
import Header from "../components/Header";
import SportsSidebar from "../components/SportsSidebar";
import WinnerFeed from "../components/WinnerFeed";
import OddsGrid from "../components/OddsGrid";
import BetSlip from "../components/BetSlip";
import { useSocket } from "../hooks/useSocket";
import { useStore } from "../store/useStore";
import { API_URL } from "../config";
import { Sparkles, ChevronLeft, ChevronRight } from "lucide-react";

export default function Home() {
  // Initialize WebSockets
  useSocket();

  const { activeSportId } = useStore();
  const [banners, setBanners] = useState<any[]>([]);
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);
  const [bannerLoading, setBannerLoading] = useState(true);

  // Fetch banners
  useEffect(() => {
    fetch(`${API_URL}/banners`)
      .then((res) => res.json())
      .then((data) => {
        if (data.banners) {
          setBanners(data.banners);
        }
      })
      .catch((err) => console.error("Error loading banners:", err))
      .finally(() => setBannerLoading(false));
  }, []);

  // Auto scroll banners
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBannerIdx((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners]);

  const handlePrevBanner = () => {
    setCurrentBannerIdx((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
  };

  const handleNextBanner = () => {
    setCurrentBannerIdx((prev) => (prev + 1) % banners.length);
  };

  return (
    <div className="min-h-screen bg-bg-main flex flex-col">
      {/* Global Header */}
      <Header />

      {/* Main Layout Container */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto relative">
        {/* Left Sports Sidebar */}
        <SportsSidebar />

        {/* Center Board Column */}
        <main className="flex-1 flex flex-col border-r border-brand-border overflow-hidden">
          {/* Banners Slider Carousel */}
          {!activeSportId && (
            <div className="px-4 md:px-6 pt-4 md:pt-6">
              {bannerLoading ? (
                <div className="w-full h-36 md:h-48 bg-bg-card rounded-xl border border-brand-border/40 animate-pulse"></div>
              ) : banners.length > 0 ? (
                <div className="relative w-full h-36 md:h-48 rounded-xl overflow-hidden group shadow-lg border border-brand-border/40 bg-bg-card">
                  {/* Banner Image */}
                  <img
                    src={banners[currentBannerIdx].imageUrl}
                    alt={banners[currentBannerIdx].title}
                    className="w-full h-full object-cover opacity-60 transition duration-700 ease-in-out"
                  />
                  {/* Overlay content */}
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-main via-transparent to-transparent flex flex-col justify-end p-4 md:p-6">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#00ff87] flex items-center gap-1 mb-1">
                      <Sparkles className="w-3.5 h-3.5" /> Promotion
                    </span>
                    <h1 className="text-white text-lg md:text-2xl font-black uppercase tracking-tight max-w-lg leading-tight">
                      {banners[currentBannerIdx].title}
                    </h1>
                  </div>

                  {/* Navigation Arrows */}
                  {banners.length > 1 && (
                    <>
                      <button
                        onClick={handlePrevBanner}
                        className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-[#00ff87] hover:text-bg-main text-white p-1.5 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleNextBanner}
                        className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-[#00ff87] hover:text-bg-main text-white p-1.5 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Core Odds Grid */}
          <OddsGrid sportId={activeSportId} />
        </main>

        {/* Right Winner Feed Column */}
        <WinnerFeed />
      </div>

      {/* Floating Interactive Bet Slip */}
      <BetSlip />
    </div>
  );
}
