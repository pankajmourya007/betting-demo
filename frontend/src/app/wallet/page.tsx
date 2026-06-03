"use client";

import { useEffect, useState } from "react";
import Header from "../../components/Header";
import { useSocket } from "../../hooks/useSocket";
import { useStore } from "../../store/useStore";
import { API_URL } from "../../config";
import { Coins, ArrowUpRight, ArrowDownRight, Award, History, BarChart3, TrendingUp, AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function WalletPage() {
  useSocket(); // maintain live updates

  const { token, user } = useStore();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [plReport, setPlReport] = useState<any>(null);

  useEffect(() => {
    if (!token) return;

    setLoading(true);
    // Fetch transactions & PL report
    Promise.all([
      fetch(`${API_URL}/wallet/transactions`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch(`${API_URL}/wallet/pl-report`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json())
    ])
      .then(([txData, plData]) => {
        if (txData.transactions) setTransactions(txData.transactions);
        if (plData) setPlReport(plData);
      })
      .catch((err) => console.error("Error loading wallet details:", err))
      .finally(() => setLoading(false));
  }, [token, user?.balance]); // reload if balance updates via sockets

  if (!token) {
    return (
      <div className="min-h-screen bg-bg-main flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <AlertTriangle className="w-12 h-12 text-[#ffaa00] mb-4 animate-bounce" />
          <h2 className="text-white text-2xl font-black uppercase">Authentication Required</h2>
          <p className="text-text-muted text-sm mt-2 mb-6">
            Please register or sign in using the buttons in the navigation bar to access your virtual coins wallet.
          </p>
          <Link href="/" className="bg-[#00ff87] hover:bg-[#00d16d] text-bg-main font-black py-2.5 px-6 rounded-lg text-xs uppercase tracking-wider transition">
            Go to Sportsbook
          </Link>
        </div>
      </div>
    );
  }

  const summary = plReport?.summary || {
    totalBets: 0,
    totalWonCount: 0,
    totalLostCount: 0,
    totalPendingCount: 0,
    totalStake: 0,
    totalReturn: 0,
    netProfit: 0
  };

  const dailyPL = plReport?.dailyPL || [];
  const sportPL = plReport?.sportPL || [];

  // Calculate SVG Chart dimensions
  const chartHeight = 120;
  const chartWidth = 400;
  const maxProfit = Math.max(...dailyPL.map((d: any) => Math.abs(d.profit)), 1000);

  return (
    <div className="min-h-screen bg-bg-main flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        {/* Page title */}
        <div>
          <h1 className="text-white text-2xl md:text-3xl font-black uppercase tracking-tight">
            Virtual Wallet Dashboard
          </h1>
          <p className="text-text-muted text-xs">
            Review ledger history, simulated return ratios, and profit analysis
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
            <div className="h-32 bg-bg-card rounded-xl border border-brand-border"></div>
            <div className="h-32 bg-bg-card rounded-xl border border-brand-border"></div>
            <div className="h-32 bg-bg-card rounded-xl border border-brand-border"></div>
          </div>
        ) : (
          <>
            {/* 1. Wallet Overview Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Active Coins */}
              <div className="bg-bg-card border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider">Available Coins</span>
                  <h3 className="text-white text-2xl font-black font-mono mt-1">
                    {user?.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </h3>
                </div>
                <div className="p-3 rounded-lg bg-[#00ff87]/10 text-[#00ff87]">
                  <Coins className="w-6 h-6" />
                </div>
              </div>

              {/* Total Stakes */}
              <div className="bg-bg-card border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider">Total Stakes</span>
                  <h3 className="text-white text-2xl font-black font-mono mt-1">
                    {summary.totalStake.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </h3>
                </div>
                <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400">
                  <History className="w-6 h-6" />
                </div>
              </div>

              {/* Net P/L */}
              <div className="bg-bg-card border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider">Net Profit / Loss</span>
                  <h3 className={`text-2xl font-black font-mono mt-1 ${summary.netProfit >= 0 ? "text-[#00ff87]" : "text-red-400"}`}>
                    {summary.netProfit >= 0 ? "+" : ""}
                    {summary.netProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </h3>
                </div>
                <div className={`p-3 rounded-lg ${summary.netProfit >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
                  {summary.netProfit >= 0 ? <ArrowUpRight className="w-6 h-6" /> : <ArrowDownRight className="w-6 h-6" />}
                </div>
              </div>

              {/* Bet Win Ratio */}
              <div className="bg-bg-card border border-brand-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider">Won / Total Bets</span>
                  <h3 className="text-white text-2xl font-black font-mono mt-1">
                    {summary.totalWonCount} <span className="text-text-muted text-sm font-normal">/ {summary.totalBets}</span>
                  </h3>
                </div>
                <div className="p-3 rounded-lg bg-amber-500/10 text-[#ffaa00]">
                  <Award className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* 2. Visual Analytics Column */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Daily Trend SVG Chart */}
              <div className="bg-bg-card border border-brand-border rounded-xl p-5 lg:col-span-2 flex flex-col justify-between">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-4 h-4 text-[#00ff87]" />
                  <h3 className="text-white text-xs font-black uppercase tracking-wider">7-Day Net Balance Delta</h3>
                </div>

                {dailyPL.length > 0 ? (
                  <div className="flex flex-col items-center">
                    <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible">
                      {/* Zero line */}
                      <line x1="0" y1={chartHeight / 2} x2={chartWidth} y2={chartHeight / 2} stroke="#334155" strokeDasharray="3 3" />
                      
                      {/* Bars representing profit/loss */}
                      {dailyPL.map((day: any, i: number) => {
                        const barWidth = chartWidth / dailyPL.length - 12;
                        const x = i * (chartWidth / dailyPL.length) + 6;
                        
                        // Map profit to height relative to maxProfit
                        const height = (Math.abs(day.profit) / maxProfit) * (chartHeight / 2);
                        const y = day.profit >= 0 ? (chartHeight / 2) - height : chartHeight / 2;
                        const fill = day.profit >= 0 ? "#00ff87" : "#ef4444";

                        return (
                          <g key={day.date} className="group cursor-pointer">
                            <rect
                              x={x}
                              y={y}
                              width={barWidth}
                              height={Math.max(height, 2)}
                              fill={fill}
                              rx="3"
                              opacity="0.8"
                              className="hover:opacity-100 transition"
                            />
                            {/* Text tag */}
                            <text
                              x={x + barWidth / 2}
                              y={day.profit >= 0 ? y - 6 : y + height + 10}
                              fill="#cbd5e1"
                              fontSize="8"
                              textAnchor="middle"
                              fontWeight="bold"
                              className="opacity-0 group-hover:opacity-100 transition duration-200"
                            >
                              {day.profit > 0 ? "+" : ""}{day.profit}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {/* X axis dates */}
                    <div className="flex justify-between w-full mt-4 text-[9px] text-text-muted font-bold px-2 uppercase">
                      {dailyPL.map((day: any) => (
                        <span key={day.date}>
                          {new Date(day.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-32 flex items-center justify-center text-text-muted text-xs">
                    No transactions in last 7 days.
                  </div>
                )}
              </div>

              {/* Sport profit breakdown */}
              <div className="bg-bg-card border border-brand-border rounded-xl p-5 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-4 h-4 text-[#ffaa00]" />
                  <h3 className="text-white text-xs font-black uppercase tracking-wider">Sport performance</h3>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto">
                  {sportPL.length > 0 ? (
                    sportPL.map((sp: any) => (
                      <div key={sp.sport} className="border-b border-brand-border/40 pb-2.5 last:border-b-0 last:pb-0">
                        <div className="flex justify-between items-center text-xs mb-1">
                          <span className="text-white font-bold">{sp.sport}</span>
                          <span className={`font-mono font-bold ${sp.net >= 0 ? "text-[#00ff87]" : "text-red-400"}`}>
                            {sp.net >= 0 ? "+" : ""}{sp.net.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between text-[10px] text-text-muted">
                          <span>Staked: {sp.stake.toLocaleString()}</span>
                          <span>Returns: {sp.winnings.toLocaleString()}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-text-muted text-xs">
                      No settled sports bets yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Transaction History Table */}
            <div className="bg-bg-card border border-brand-border rounded-xl overflow-hidden">
              <div className="p-5 border-b border-brand-border bg-bg-sidebar/40 flex items-center gap-2">
                <History className="w-4 h-4 text-[#00ff87]" />
                <h3 className="text-white text-xs font-black uppercase tracking-wider">Transaction Ledger</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-brand-border text-text-muted font-bold uppercase tracking-wider text-[10px] bg-bg-sidebar/20">
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Transaction Type</th>
                      <th className="p-4">Reference ID</th>
                      <th className="p-4 text-right">Amount</th>
                      <th className="p-4 text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/45">
                    {transactions.length > 0 ? (
                      transactions.map((tx) => {
                        const isPositive = tx.amount >= 0;
                        const displayType = tx.type
                          .replace("_", " ")
                          .toLowerCase()
                          .replace(/\b\w/g, (c: string) => c.toUpperCase());

                        return (
                          <tr key={tx.id} className="hover:bg-bg-sidebar/10 transition">
                            <td className="p-4 text-text-normal">
                              {new Date(tx.createdAt).toLocaleString()}
                            </td>
                            <td className="p-4">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                tx.type === "BET_WIN"
                                  ? "bg-emerald-950/40 text-emerald-400 border border-emerald-500/20"
                                  : tx.type === "BET_PLACE"
                                  ? "bg-blue-950/40 text-blue-400 border border-blue-500/20"
                                  : tx.type === "WELCOME_BONUS"
                                  ? "bg-amber-950/40 text-amber-400 border border-amber-500/20"
                                  : "bg-red-950/40 text-red-400 border border-red-500/20"
                              }`}>
                                {displayType}
                              </span>
                            </td>
                            <td className="p-4 text-text-muted font-mono truncate max-w-[150px]" title={tx.referenceId || "N/A"}>
                              {tx.referenceId || "N/A"}
                            </td>
                            <td className={`p-4 text-right font-bold font-mono ${isPositive ? "text-[#00ff87]" : "text-red-400"}`}>
                              {isPositive ? "+" : ""}
                              {tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="p-4 text-right text-white font-mono">
                              {tx.balanceAfter.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-text-muted text-xs">
                          No wallet transactions logged yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
