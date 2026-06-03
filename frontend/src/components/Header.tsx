"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "../store/useStore";
import { API_URL } from "../config";
import { Coins, User as UserIcon, LogOut, ShieldAlert, BookOpen } from "lucide-react";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, token, setToken, setUser } = useStore();

  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [showAuthModal, setShowAuthModal] = useState<"login" | "register" | null>(null);

  // Form states
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginId, setLoginId] = useState(""); // username or email
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch announcements
  useEffect(() => {
    fetch(`${API_URL}/announcements`)
      .then((res) => res.json())
      .then((data) => {
        if (data.announcements) {
          setAnnouncements(data.announcements);
        }
      })
      .catch((err) => console.error("Error loading announcements:", err));
  }, []);

  // Check auth session from localStorage on mount
  useEffect(() => {
    const localToken = localStorage.getItem("goodwin_token");
    if (localToken) {
      setToken(localToken);
      // Fetch profile
      fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${localToken}` }
      })
        .then((res) => {
          if (!res.ok) throw new Error("Invalid session");
          return res.json();
        })
        .then((data) => {
          if (data.user) {
            setUser(data.user);
          }
        })
        .catch(() => {
          setToken(null);
          setUser(null);
        });
    }
  }, [setToken, setUser]);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    router.push("/");
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoading(true);

    const isLogin = showAuthModal === "login";
    const endpoint = isLogin ? "/auth/login" : "/auth/register";
    const payload = isLogin 
      ? { loginId, password } 
      : { username, email, password };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      setToken(data.token);
      setUser(data.user);
      setShowAuthModal(null);
      
      // Reset form states
      setUsername("");
      setEmail("");
      setPassword("");
      setLoginId("");

      router.refresh();
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full flex flex-col bg-bg-nav border-b border-brand-border">
      {/* 1. Ticker Announcements Ticker */}
      <div className="w-full bg-[#00ff87]/10 text-[#00ff87] text-xs py-1.5 px-4 overflow-hidden border-b border-[#00ff87]/20 flex items-center gap-2">
        <span className="font-bold shrink-0 tracking-wider flex items-center gap-1 uppercase">
          <BookOpen className="w-3.5 h-3.5" /> Notice:
        </span>
        <div className="relative w-full overflow-hidden h-4">
          <div className="animate-ticker absolute whitespace-nowrap">
            {announcements.length > 0
              ? announcements.map((a) => `[ ${a.title}: ${a.content} ]`).join("  •  ")
              : "[ Strictly virtual currency platform. No real-money deposit or withdrawals permitted. Start with 100,000 free coins. ]"}
          </div>
        </div>
      </div>

      {/* 2. Main Navigation Bar */}
      <div className="h-16 px-6 flex items-center justify-between gap-4 max-w-7xl mx-auto w-full">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 font-black text-2xl tracking-tighter text-white hover:opacity-90">
          GOOD<span className="text-[#00ff87]">WIN</span>
          <span className="text-[10px] uppercase font-bold tracking-widest bg-brand-border px-1.5 py-0.5 rounded text-text-muted">
            Demo
          </span>
        </Link>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-text-normal">
          <Link href="/" className={`hover:text-white transition ${pathname === "/" ? "text-[#00ff87]" : ""}`}>
            Sportsbook
          </Link>
          {user && (
            <Link href="/wallet" className={`hover:text-white transition ${pathname === "/wallet" ? "text-[#00ff87]" : ""}`}>
              My Wallet
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <Link href="/admin" className={`hover:text-white transition flex items-center gap-1 text-[#ffaa00] ${pathname === "/admin" ? "text-amber-300" : ""}`}>
              <ShieldAlert className="w-4 h-4" /> Admin Panel
            </Link>
          )}
        </nav>

        {/* User Balance and Profile Actions */}
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              {/* Virtual Coin Balance Indicator */}
              <div className="bg-bg-card border border-brand-border py-1.5 px-3 rounded-lg flex items-center gap-2 glow-primary">
                <Coins className="w-4 h-4 text-[#00ff87] animate-pulse" />
                <span className="font-extrabold text-white text-sm">
                  {user.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-text-muted font-bold">
                  Coins
                </span>
              </div>

              {/* User Dropdown/Details */}
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-white text-xs font-bold leading-tight">
                  @{user.username}
                </span>
                <span className="text-[10px] text-text-muted capitalize">
                  {user.role} Account
                </span>
              </div>

              {/* Logout Action */}
              <button
                onClick={handleLogout}
                title="Logout"
                className="p-2 rounded-lg bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowAuthModal("login")}
                className="text-white hover:text-[#00ff87] px-4 py-2 text-sm font-bold transition cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => setShowAuthModal("register")}
                className="bg-[#00ff87] hover:bg-[#00d16d] text-bg-main px-4 py-2 rounded-lg text-sm font-extrabold transition shadow shadow-[#00ff87]/20 cursor-pointer"
              >
                Join Now
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Authentication Modal Overlay */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-bg-card border border-brand-border rounded-xl shadow-2xl p-6 relative overflow-hidden">
            {/* Corner visual decoration */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#00ff87]/5 rounded-full blur-xl"></div>
            
            <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-tight">
              {showAuthModal === "login" ? "Welcome Back" : "Create Account"}
            </h2>
            <p className="text-text-muted text-xs mb-4">
              {showAuthModal === "login" 
                ? "Enter credentials to access your virtual tokens" 
                : "Sign up to receive 100,000 free simulated coins"}
            </p>

            {authError && (
              <div className="mb-4 p-3 bg-red-950/40 border border-red-500/20 text-red-400 rounded-lg text-xs font-semibold">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {showAuthModal === "register" ? (
                <>
                  <div>
                    <label className="block text-text-normal text-xs font-bold mb-1 uppercase">Username</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. betking99"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white text-sm outline-none focus:border-[#00ff87] transition"
                    />
                  </div>
                  <div>
                    <label className="block text-text-normal text-xs font-bold mb-1 uppercase">Email Address</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. gamer@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white text-sm outline-none focus:border-[#00ff87] transition"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-text-normal text-xs font-bold mb-1 uppercase">Username or Email</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter email or username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white text-sm outline-none focus:border-[#00ff87] transition"
                  />
                </div>
              )}

              <div>
                <label className="block text-text-normal text-xs font-bold mb-1 uppercase">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-bg-main border border-brand-border rounded-lg py-2 px-3 text-white text-sm outline-none focus:border-[#00ff87] transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#00ff87] hover:bg-[#00d16d] disabled:bg-emerald-900 disabled:text-emerald-500 text-bg-main font-bold py-2.5 rounded-lg text-sm tracking-wide uppercase transition cursor-pointer"
              >
                {loading ? "Processing..." : showAuthModal === "login" ? "Sign In" : "Register & Get 100k"}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-brand-border text-center text-xs text-text-muted">
              {showAuthModal === "login" ? (
                <p>
                  Don't have an account?{" "}
                  <button 
                    onClick={() => { setShowAuthModal("register"); setAuthError(""); }}
                    className="text-[#00ff87] font-bold hover:underline cursor-pointer"
                  >
                    Register here
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{" "}
                  <button 
                    onClick={() => { setShowAuthModal("login"); setAuthError(""); }}
                    className="text-[#00ff87] font-bold hover:underline cursor-pointer"
                  >
                    Sign In instead
                  </button>
                </p>
              )}
            </div>

            <button
              onClick={() => { setShowAuthModal(null); setAuthError(""); }}
              className="absolute top-4 right-4 text-text-muted hover:text-white font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
