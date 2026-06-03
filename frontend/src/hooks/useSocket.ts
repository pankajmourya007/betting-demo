import { useEffect } from "react";
import { io } from "socket.io-client";
import { BACKEND_URL } from "../config";
import { useStore } from "../store/useStore";

export function useSocket() {
  const { setSocket, updateBalance, user } = useStore();

  useEffect(() => {
    // Connect to WebSocket server
    const socketInstance = io(BACKEND_URL, {
      transports: ["websocket"],
      autoConnect: true
    });

    setSocket(socketInstance);

    socketInstance.on("connect", () => {
      console.log("Connected to live sportsbook WebSocket stream");
    });

    // Listen for personal wallet balance updates
    if (user?.id) {
      const channel = `wallet_update_${user.id}`;
      socketInstance.on(channel, (data: { balance: number; message: string }) => {
        updateBalance(data.balance);
        // Custom event notification can be handled globally or shown as alert
        console.log("Wallet update received:", data.message);
      });
    }

    return () => {
      if (user?.id) {
        socketInstance.off(`wallet_update_${user.id}`);
      }
      socketInstance.disconnect();
      setSocket(null);
    };
  }, [user?.id, setSocket, updateBalance]);
}
