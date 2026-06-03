"use client";

import { useEffect, useState } from "react";
import Header from "../../components/Header";
import { useStore } from "../../store/useStore";
import { API_URL } from "../../config";
import { ShieldAlert, Plus, RefreshCw, Trophy, Users, Image as ImageIcon, Megaphone, Trash2, Calendar, Settings } from "lucide-react";
import Link from "next/link";

export default function AdminPage() {
  const { token, user } = useStore();
  const [activeTab, setActiveTab] = useState<"matches" | "create" | "marketing" | "users">("matches");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // DB States
  const [sports, setSports] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  // Form states - Create Match
  const [sportId, setSportId] = useState("");
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [startTime, setStartTime] = useState("");

  // Form states - Banner/Announcement
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [bannerLink, setBannerLink] = useState("");
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");

  // Form states - User Balance Adjustment
  const [adjustingUserId, setAdjustingUserId] = useState("");
  const [adjustBalanceVal, setAdjustBalanceVal] = useState<number>(0);

  // Fetch functions
  const loadSports = () => {
    fetch(`${API_URL}/sports`)
      .then((res) => res.json())
      .then((data) => {
        if (data.sports) {
          setSports(data.sports);
          if (data.sports.length > 0) setSportId(data.sports[0].id);
        }
      });
  };

  const loadEvents = () => {
    setLoading(true);
    fetch(`${API_URL}/events?status=all`) // returns all statuses for admin
      .then((res) => res.json())
      .then((data) => {
        if (data.events) setEvents(data.events);
      })
      .finally(() => setLoading(false));
  };

  const loadUsers = () => {
    if (!token) return;
    fetch(`${API_URL}/admin/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.users) setUsersList(data.users);
      });
  };

  const loadMarketing = () => {
    Promise.all([
      fetch(`${API_URL}/banners`).then((r) => r.json()),
      fetch(`${API_URL}/announcements`).then((r) => r.json())
    ]).then(([bData, aData]) => {
      if (bData.banners) setBanners(bData.banners);
      if (aData.announcements) setAnnouncements(aData.announcements);
    });
  };

  useEffect(() => {
    if (!token || user?.role !== "ADMIN") return;
    loadSports();
    loadEvents();
    loadUsers();
    loadMarketing();
  }, [token, user]);

  // Auth block
  if (!token || user?.role !== "ADMIN") {
    return (
      <div className="min-h-screen bg-bg-main flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <ShieldAlert className="w-12 h-12 text-red-500 mb-4 animate-pulse" />
          <h2 className="text-white text-2xl font-black uppercase">Access Denied</h2>
          <p className="text-text-muted text-sm mt-2 mb-6">
            Admin rights are required to view this interface. Please login using an administrator account.
          </p>
          <Link href="/" className="bg-[#00ff87] hover:bg-[#00d16d] text-bg-main font-black py-2.5 px-6 rounded-lg text-xs uppercase tracking-wider transition">
            Go to Sportsbook
          </Link>
        </div>
      </div>
    );
  }

  // Action - Create Match
  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!sportId || !homeTeam || !awayTeam || !startTime) {
      setError("Please fill in all match fields.");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/admin/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ sportId, homeTeam, awayTeam, startTime })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create event");

      setSuccess(`Created match: ${homeTeam} vs ${awayTeam}`);
      setHomeTeam("");
      setAwayTeam("");
      setStartTime("");
      loadEvents();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Action - Update Score
  const handleUpdateScore = async (eventId: string, scoreHome: number, scoreAway: number) => {
    try {
      const res = await fetch(`${API_URL}/admin/events/${eventId}/score`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ scoreHome, scoreAway })
      });

      if (!res.ok) throw new Error("Failed to update score");
      
      setEvents((prev) =>
        prev.map((e) => (e.id === eventId ? { ...e, scoreHome, scoreAway } : e))
      );
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action - Update Outcome Odds
  const handleUpdateOdds = async (outcomeId: string, oddsVal: number) => {
    if (isNaN(oddsVal) || oddsVal < 1.01) return;
    try {
      const res = await fetch(`${API_URL}/admin/outcomes/${outcomeId}/odds`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ odds: oddsVal })
      });

      if (!res.ok) throw new Error("Failed to update odds");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action - Update User Balance
  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!adjustingUserId || adjustBalanceVal < 0) {
      setError("Select a user and input a non-negative balance.");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/admin/users/${adjustingUserId}/balance`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ balance: adjustBalanceVal })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to adjust balance");

      setSuccess("User wallet balance adjusted successfully.");
      setAdjustingUserId("");
      setAdjustBalanceVal(0);
      loadUsers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Action - Create Banner
  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle || !bannerImage) return;

    try {
      const res = await fetch(`${API_URL}/admin/banners`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title: bannerTitle, imageUrl: bannerImage, linkUrl: bannerLink })
      });

      if (!res.ok) throw new Error("Failed to add banner");
      
      setBannerTitle("");
      setBannerImage("");
      setBannerLink("");
      loadMarketing();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action - Delete Banner
  const handleDeleteBanner = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/admin/banners/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      loadMarketing();
    } catch {
      alert("Failed to delete banner");
    }
  };

  // Action - Create Announcement
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle || !annContent) return;

    try {
      const res = await fetch(`${API_URL}/admin/announcements`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title: annTitle, content: annContent })
      });

      if (!res.ok) throw new Error("Failed to add announcement");
      
      setAnnTitle("");
      setAnnContent("");
      loadMarketing();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Action - Delete Announcement
  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}/admin/announcements/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      loadMarketing();
    } catch {
      alert("Failed to delete announcement");
    }
  };

  return (
    <div className="min-h-screen bg-bg-main flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        {/* Title */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-white text-2xl md:text-3xl font-black uppercase tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-8 h-8 text-[#ffaa00]" /> Admin Control Panel
            </h1>
            <p className="text-text-muted text-xs">
              System diagnostics, match setups, virtual currencies adjustment, and promotions
            </p>
          </div>

          <div className="flex bg-bg-card border border-brand-border p-1 rounded-lg text-xs font-bold">
            <button
              onClick={() => setActiveTab("matches")}
              className={`px-3 py-1.5 rounded transition cursor-pointer ${
                activeTab === "matches" ? "bg-[#ffaa00]/15 text-[#ffaa00]" : "text-text-normal hover:text-white"
              }`}
            >
              Live Matches
            </button>
            <button
              onClick={() => setActiveTab("create")}
              className={`px-3 py-1.5 rounded transition cursor-pointer ${
                activeTab === "create" ? "bg-[#ffaa00]/15 text-[#ffaa00]" : "text-text-normal hover:text-white"
              }`}
            >
              Add Match
            </button>
            <button
              onClick={() => setActiveTab("marketing")}
              className={`px-3 py-1.5 rounded transition cursor-pointer ${
                activeTab === "marketing" ? "bg-[#ffaa00]/15 text-[#ffaa00]" : "text-text-normal hover:text-white"
              }`}
            >
              Marketing
            </button>
            <button
              onClick={() => setActiveTab("users")}
              className={`px-3 py-1.5 rounded transition cursor-pointer ${
                activeTab === "users" ? "bg-[#ffaa00]/15 text-[#ffaa00]" : "text-text-normal hover:text-white"
              }`}
            >
              Users
            </button>
          </div>
        </div>

        {/* Global Notifications */}
        {error && <div className="p-3 bg-red-950/40 border border-red-500/20 text-red-400 rounded-lg text-xs font-bold">{error}</div>}
        {success && <div className="p-3 bg-emerald-950/40 border border-[#00ff87]/20 text-[#00ff87] rounded-lg text-xs font-bold">{success}</div>}

        {/* Tab 1: Live Matches Management */}
        {activeTab === "matches" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-bg-card border border-brand-border p-4 rounded-xl">
              <h3 className="text-white text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#ffaa00]" /> Match Live Monitor
              </h3>
              <button onClick={loadEvents} className="p-2 rounded bg-bg-sidebar border border-brand-border hover:bg-bg-main text-text-normal cursor-pointer">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="h-40 bg-bg-card rounded-xl animate-pulse"></div>
            ) : events.length === 0 ? (
              <div className="text-center p-8 bg-bg-card border border-brand-border rounded-xl text-text-muted text-xs">
                No matches seeded. Add a match to begin odds fluctuations.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {events.map((event) => (
                  <div key={event.id} className="bg-bg-card border border-brand-border rounded-xl p-4 space-y-4">
                    <div className="flex justify-between items-center text-xs border-b border-brand-border/40 pb-2">
                      <span className="text-[#00ff87] font-black uppercase tracking-wider">{event.sport.name}</span>
                      <span className={`px-2 py-0.5 rounded font-bold ${
                        event.status === "LIVE" ? "bg-red-500/10 text-red-400" : event.status === "COMPLETED" ? "bg-slate-800 text-text-muted" : "bg-blue-500/10 text-blue-400"
                      }`}>
                        {event.status}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      {/* Score editor */}
                      <div className="flex-1">
                        <h4 className="text-white text-sm font-extrabold mb-2">
                          {event.homeTeam} v {event.awayTeam}
                        </h4>
                        
                        {event.status === "LIVE" && (
                          <div className="flex items-center gap-2">
                            {/* Score adjusters */}
                            <div className="flex items-center bg-bg-main border border-brand-border rounded-lg overflow-hidden">
                              <button
                                onClick={() => handleUpdateScore(event.id, Math.max(0, event.scoreHome - 1), event.scoreAway)}
                                className="px-3 py-1 hover:bg-brand-border font-bold text-white cursor-pointer"
                              >
                                -
                              </button>
                              <span className="px-4 text-white font-black font-mono">{event.scoreHome}</span>
                              <button
                                onClick={() => handleUpdateScore(event.id, event.scoreHome + 1, event.scoreAway)}
                                className="px-3 py-1 hover:bg-brand-border font-bold text-white cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                            
                            <span className="text-text-muted text-xs font-bold">:</span>

                            <div className="flex items-center bg-bg-main border border-brand-border rounded-lg overflow-hidden">
                              <button
                                onClick={() => handleUpdateScore(event.id, event.scoreHome, Math.max(0, event.scoreAway - 1))}
                                className="px-3 py-1 hover:bg-brand-border font-bold text-white cursor-pointer"
                              >
                                -
                              </button>
                              <span className="px-4 text-white font-black font-mono">{event.scoreAway}</span>
                              <button
                                onClick={() => handleUpdateScore(event.id, event.scoreHome, event.scoreAway + 1)}
                                className="px-3 py-1 hover:bg-brand-border font-bold text-white cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Odds Tuning */}
                      <div className="w-full sm:w-auto">
                        <span className="text-[10px] text-text-muted font-bold block mb-1 uppercase tracking-wider">
                          Tune Active Odds (Matches Winner)
                        </span>
                        
                        <div className="flex flex-wrap gap-2">
                          {event.markets
                            .find((m: any) => m.type === "MATCH_WINNER")
                            ?.outcomes.map((o: any) => (
                              <div key={o.id} className="flex items-center bg-bg-main border border-brand-border rounded px-2 py-1 gap-1.5">
                                <span className="text-text-muted text-[10px] truncate max-w-[60px]" title={o.name}>{o.name}</span>
                                <input
                                  type="number"
                                  step="0.05"
                                  min="1.01"
                                  defaultValue={o.odds}
                                  onBlur={(e) => handleUpdateOdds(o.id, parseFloat(e.target.value))}
                                  className="w-12 bg-transparent text-white font-bold font-mono text-xs outline-none text-right"
                                />
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Create Match Form */}
        {activeTab === "create" && (
          <div className="bg-bg-card border border-brand-border rounded-xl p-5 max-w-xl mx-auto">
            <h3 className="text-white text-base font-black uppercase tracking-wider flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-[#ffaa00]" /> Schedule Simulated Event
            </h3>

            <form onSubmit={handleCreateMatch} className="space-y-4 text-xs font-bold text-text-normal">
              <div>
                <label className="block uppercase text-text-muted mb-1 text-[10px]">Select Sport</label>
                <select
                  value={sportId}
                  onChange={(e) => setSportId(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-2.5 px-3 text-white outline-none focus:border-[#00ff87] font-semibold"
                >
                  {sports.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-muted mb-1 text-[10px]">Home Team / Player A</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Manchester City"
                    value={homeTeam}
                    onChange={(e) => setHomeTeam(e.target.value)}
                    className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white outline-none focus:border-[#00ff87] font-semibold"
                  />
                </div>
                <div>
                  <label className="block uppercase text-text-muted mb-1 text-[10px]">Away Team / Player B</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Liverpool"
                    value={awayTeam}
                    onChange={(e) => setAwayTeam(e.target.value)}
                    className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white outline-none focus:border-[#00ff87] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-text-muted mb-1 text-[10px]">Event Kickoff Time</label>
                <input
                  type="datetime-local"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white outline-none focus:border-[#00ff87] font-semibold"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#00ff87] hover:bg-[#00d16d] text-bg-main font-black py-2.5 rounded-lg uppercase tracking-wider transition cursor-pointer"
              >
                Create and Seed Match Markets
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Marketing Banners & Announcements */}
        {activeTab === "marketing" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Banner block */}
            <div className="bg-bg-card border border-brand-border rounded-xl p-5 space-y-4">
              <h3 className="text-white text-sm font-black uppercase tracking-wider flex items-center gap-2 border-b border-brand-border/40 pb-2">
                <ImageIcon className="w-4 h-4 text-[#ffaa00]" /> Promo Banners
              </h3>

              <form onSubmit={handleCreateBanner} className="space-y-3 text-xs font-bold text-text-normal">
                <input
                  type="text"
                  placeholder="Banner Title"
                  required
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-1.5 px-3 text-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Image URL (Unsplash/Direct)"
                  required
                  value={bannerImage}
                  onChange={(e) => setBannerImage(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-1.5 px-3 text-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Link URL (e.g. /dashboard or empty)"
                  value={bannerLink}
                  onChange={(e) => setBannerLink(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-1.5 px-3 text-white outline-none"
                />
                <button type="submit" className="w-full bg-[#00ff87] text-bg-main font-black py-1.5 rounded-lg uppercase cursor-pointer">
                  Add Banner
                </button>
              </form>

              <div className="space-y-2 overflow-y-auto max-h-48 pr-1">
                {banners.map((b) => (
                  <div key={b.id} className="flex justify-between items-center bg-bg-main border border-brand-border/60 p-2 rounded-lg text-[10px]">
                    <span className="text-white font-bold truncate max-w-[200px]">{b.title}</span>
                    <button onClick={() => handleDeleteBanner(b.id)} className="text-red-400 hover:text-red-300 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Announcement block */}
            <div className="bg-bg-card border border-brand-border rounded-xl p-5 space-y-4">
              <h3 className="text-white text-sm font-black uppercase tracking-wider flex items-center gap-2 border-b border-brand-border/40 pb-2">
                <Megaphone className="w-4 h-4 text-[#ffaa00]" /> Announcement Ticker
              </h3>

              <form onSubmit={handleCreateAnnouncement} className="space-y-3 text-xs font-bold text-text-normal">
                <input
                  type="text"
                  placeholder="Notice Title"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-1.5 px-3 text-white outline-none"
                />
                <textarea
                  placeholder="Notice message (Keep it concise for marquee)..."
                  required
                  rows={2}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-1.5 px-3 text-white outline-none"
                />
                <button type="submit" className="w-full bg-[#00ff87] text-bg-main font-black py-1.5 rounded-lg uppercase cursor-pointer">
                  Add Notice
                </button>
              </form>

              <div className="space-y-2 overflow-y-auto max-h-48 pr-1">
                {announcements.map((a) => (
                  <div key={a.id} className="flex justify-between items-center bg-bg-main border border-brand-border/60 p-2 rounded-lg text-[10px]">
                    <span className="text-white font-bold truncate max-w-[200px]">{a.title}</span>
                    <button onClick={() => handleDeleteAnnouncement(a.id)} className="text-red-400 hover:text-red-300 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: User Wallets and balances */}
        {activeTab === "users" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Balance adjuster form */}
            <div className="bg-bg-card border border-brand-border rounded-xl p-5 flex flex-col justify-start">
              <h3 className="text-white text-sm font-black uppercase tracking-wider flex items-center gap-2 border-b border-brand-border/40 pb-2 mb-4">
                <Settings className="w-4 h-4 text-[#ffaa00]" /> Adjust User Balance
              </h3>

              <form onSubmit={handleAdjustBalance} className="space-y-4 text-xs font-bold text-text-normal">
                <div>
                  <label className="block uppercase text-text-muted mb-1 text-[10px]">Select User Profile</label>
                  <select
                    value={adjustingUserId}
                    onChange={(e) => setAdjustingUserId(e.target.value)}
                    className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white outline-none font-semibold"
                  >
                    <option value="">-- Choose User --</option>
                    {usersList.map((u) => (
                      <option key={u.id} value={u.id}>@{u.username} ({u.balance.toLocaleString()} 🪙)</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block uppercase text-text-muted mb-1 text-[10px]">Set New Simulated Coins Amount</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 250000"
                    value={adjustBalanceVal}
                    onChange={(e) => setAdjustBalanceVal(parseFloat(e.target.value) || 0)}
                    className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white outline-none font-semibold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#00ff87] hover:bg-[#00d16d] text-bg-main font-black py-2 rounded-lg uppercase tracking-wider transition cursor-pointer"
                >
                  Apply Balance Adjustment
                </button>
              </form>
            </div>

            {/* Users listing */}
            <div className="bg-bg-card border border-brand-border rounded-xl lg:col-span-2 overflow-hidden">
              <div className="p-4 border-b border-brand-border bg-bg-sidebar/40 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#ffaa00]" />
                <h3 className="text-white text-xs font-black uppercase tracking-wider">Registered Demo Accounts</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-brand-border text-text-muted font-bold uppercase tracking-wider text-[10px] bg-bg-sidebar/20">
                      <th className="p-3">Username</th>
                      <th className="p-3">Email Address</th>
                      <th className="p-3">Security Role</th>
                      <th className="p-3 text-right">Virtual Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/45 text-text-normal">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-bg-sidebar/10">
                        <td className="p-3 font-bold">@{u.username}</td>
                        <td className="p-3">{u.email}</td>
                        <td className="p-3 capitalize">{u.role}</td>
                        <td className="p-3 text-right font-bold text-white font-mono">{u.balance.toLocaleString()} 🪙</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
