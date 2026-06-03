"use client";

import { useState } from "react";
import { useStore } from "../store/useStore";
import { API_URL } from "../config";
import { Trash2, ShoppingCart, HelpCircle, CheckCircle } from "lucide-react";

export default function BetSlip() {
  const { betSlip, removeFromBetSlip, updateStake, clearBetSlip, user, token, updateBalance } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (betSlip.length === 0) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="bg-bg-card hover:bg-bg-sidebar border border-brand-border text-text-normal p-3 rounded-full shadow-2xl flex items-center gap-2 cursor-pointer transition relative"
        >
          <ShoppingCart className="w-5 h-5 text-[#00ff87]" />
          <span className="text-xs font-bold font-mono">Bet Slip (0)</span>
        </button>
      </div>
    );
  }

  // Calculate totals
  const totalStake = betSlip.reduce((sum, item) => sum + item.stake, 0);
  const totalReturn = betSlip.reduce((sum, item) => sum + item.stake * item.odds, 0);

  const handlePlaceBets = async () => {
    if (!user || !token) {
      setError("Please sign in or register to place simulated bets.");
      return;
    }

    if (totalStake > user.balance) {
      setError("Insufficient virtual balance for these stakes.");
      return;
    }

    setError("");
    setSuccess("");
    setPlacing(true);

    try {
      let finalNewBalance = user.balance;

      // Place each bet in sequence
      for (const selection of betSlip) {
        const res = await fetch(`${API_URL}/bets/place`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            outcomeId: selection.outcomeId,
            stake: selection.stake
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to place bet");
        }
        finalNewBalance = data.newBalance;
      }

      // Update store state on success
      updateBalance(finalNewBalance);
      setSuccess("Simulated bets placed successfully! Good Luck!");
      clearBetSlip();

      // Clear success notification after 5s
      setTimeout(() => {
        setSuccess("");
      }, 5000);

    } catch (err: any) {
      setError(err.message || "An error occurred while placing bets.");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {/* 1. Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-brand-primary hover:bg-brand-primary-dark text-bg-main font-black p-3.5 rounded-full shadow-2xl flex items-center gap-2 cursor-pointer transition glow-primary relative"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider">
            Bet Slip ({betSlip.length})
          </span>
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-primary-dark opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#ffaa00]"></span>
          </span>
        </button>
      )}

      {/* 2. Slide-up slip card */}
      {isOpen && (
        <div className="w-[360px] max-h-[500px] bg-bg-card border border-brand-border rounded-xl shadow-2xl flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="bg-bg-sidebar border-b border-brand-border p-3.5 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#00ff87]" />
              <span className="text-white text-xs font-black uppercase tracking-wider">
                Simulated Slip
              </span>
              <span className="bg-[#00ff87]/15 text-[#00ff87] text-[10px] font-bold px-2 py-0.5 rounded-full">
                {betSlip.length} Active
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={clearBetSlip}
                className="text-text-muted hover:text-red-400 p-1 rounded transition cursor-pointer"
                title="Clear All Selections"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="text-text-muted hover:text-white text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Alert messages */}
          {error && (
            <div className="p-2.5 bg-red-950/40 border-b border-red-500/20 text-red-400 text-[11px] font-semibold text-center">
              {error}
            </div>
          )}

          {success && (
            <div className="p-2.5 bg-emerald-950/40 border-b border-[#00ff87]/20 text-[#00ff87] text-[11px] font-semibold text-center flex items-center justify-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" />
              {success}
            </div>
          )}

          {/* Selections List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-bg-main/30">
            {betSlip.map((selection) => {
              const estPayout = selection.stake * selection.odds;

              return (
                <div
                  key={selection.outcomeId}
                  className="bg-bg-card border border-brand-border/60 hover:border-brand-border rounded-lg p-2.5 relative group"
                >
                  {/* Remove button */}
                  <button
                    onClick={() => removeFromBetSlip(selection.outcomeId)}
                    className="absolute top-2 right-2 text-text-muted hover:text-red-400 text-xs font-bold transition opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    ✕
                  </button>

                  <div className="flex items-center gap-1.5 mb-1 text-[10px] text-text-muted uppercase font-bold">
                    <span>{selection.sportSlug}</span>
                    <span>•</span>
                    <span className="text-[#ffaa00]">{selection.marketName}</span>
                  </div>

                  <h4 className="text-white text-xs font-bold pr-5 truncate">
                    {selection.homeTeam} v {selection.awayTeam}
                  </h4>

                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-border/30">
                    <div className="flex flex-col">
                      <span className="text-[#00ff87] text-xs font-black">
                        {selection.outcomeName}
                      </span>
                      <span className="text-[10px] text-text-muted font-mono mt-0.5">
                        Odds: {selection.odds.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex flex-col items-end">
                      <div className="flex items-center bg-bg-main border border-brand-border rounded px-1.5 py-0.5 max-w-[80px]">
                        <input
                          type="number"
                          min="1"
                          value={selection.stake}
                          onChange={(e) => updateStake(selection.outcomeId, parseInt(e.target.value) || 0)}
                          className="w-full bg-transparent text-right text-xs font-extrabold text-white outline-none"
                        />
                        <span className="text-[8px] text-text-muted font-bold ml-0.5">🪙</span>
                      </div>
                      <span className="text-[9px] text-text-muted mt-1">
                        Est: <strong className="text-[#00ff87] font-mono">{(estPayout).toFixed(2)}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer summary & submit */}
          <div className="bg-bg-sidebar border-t border-brand-border p-3.5 space-y-3.5">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-text-normal">
                <span>Total Simulated Stake:</span>
                <span className="font-bold text-white font-mono">{totalStake.toLocaleString()} 🪙</span>
              </div>
              <div className="flex justify-between text-text-normal">
                <span>Est. Virtual Payout:</span>
                <span className="font-extrabold text-[#00ff87] font-mono">{totalReturn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 🪙</span>
              </div>
            </div>

            <button
              onClick={handlePlaceBets}
              disabled={placing}
              className="w-full bg-[#00ff87] hover:bg-[#00d16d] disabled:bg-emerald-900 disabled:text-emerald-500 text-bg-main font-black py-2.5 rounded-lg text-xs tracking-wider uppercase transition shadow-lg shadow-[#00ff87]/10 cursor-pointer"
            >
              {placing ? "Submitting bet..." : "Place Virtual Bet"}
            </button>

            <span className="text-[8px] text-text-muted block text-center uppercase tracking-widest flex items-center justify-center gap-1 font-semibold">
              <HelpCircle className="w-2.5 h-2.5" /> Demo platforms use no real capital
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
