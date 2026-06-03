import { create } from "zustand";

export interface BetSlipSelection {
  outcomeId: string;
  outcomeName: string;
  odds: number;
  marketId: string;
  marketName: string;
  eventId: string;
  homeTeam: string;
  awayTeam: string;
  sportSlug: string;
  stake: number;
}

interface AppState {
  token: string | null;
  user: {
    id: string;
    username: string;
    email: string;
    role: "USER" | "ADMIN";
    balance: number;
  } | null;
  activeSportId: string | null;
  betSlip: BetSlipSelection[];
  socket: any;
  setToken: (token: string | null) => void;
  setUser: (user: any) => void;
  updateBalance: (balance: number) => void;
  setActiveSportId: (sportId: string | null) => void;
  addToBetSlip: (selection: Omit<BetSlipSelection, "stake">) => void;
  removeFromBetSlip: (outcomeId: string) => void;
  updateStake: (outcomeId: string, stake: number) => void;
  clearBetSlip: () => void;
  setSocket: (socket: any) => void;
}

export const useStore = create<AppState>((set) => ({
  token: null,
  user: null,
  activeSportId: null,
  betSlip: [],
  socket: null,

  setToken: (token) => {
    if (typeof window !== "undefined") {
      if (token) {
        localStorage.setItem("goodwin_token", token);
      } else {
        localStorage.removeItem("goodwin_token");
      }
    }
    set({ token });
  },

  setUser: (user) => set({ user }),

  updateBalance: (balance) =>
    set((state) => ({
      user: state.user ? { ...state.user, balance } : null
    })),

  setActiveSportId: (activeSportId) => set({ activeSportId }),

  addToBetSlip: (selection) =>
    set((state) => {
      // Check if already in bet slip
      const exists = state.betSlip.some((s) => s.outcomeId === selection.outcomeId);
      if (exists) return {}; // No duplicate outcomes

      // For Match Winner, if another outcome from the SAME market is already in the bet slip, replace it or keep both?
      // Usually, you can only bet on one outcome per market per slip (or it is treated as separate bets).
      // Let's filter out other selections from the same market to avoid contradictory single slips.
      const filteredSlip = state.betSlip.filter((s) => s.marketId !== selection.marketId);

      return {
        betSlip: [...filteredSlip, { ...selection, stake: 100 }] // Default stake 100
      };
    }),

  removeFromBetSlip: (outcomeId) =>
    set((state) => ({
      betSlip: state.betSlip.filter((s) => s.outcomeId !== outcomeId)
    })),

  updateStake: (outcomeId, stake) =>
    set((state) => ({
      betSlip: state.betSlip.map((s) =>
        s.outcomeId === outcomeId ? { ...s, stake: Math.max(0, stake) } : s
      )
    })),

  clearBetSlip: () => set({ betSlip: [] }),

  setSocket: (socket) => set({ socket })
}));
