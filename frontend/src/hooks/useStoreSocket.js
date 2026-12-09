import { useEffect } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL } from "../api";

export function useStoreSocket(storeId, onOrderEvent) {
  useEffect(() => {
    if (!storeId) return;
    const socket = io(SOCKET_URL, { reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 1000 });
    socket.on("connect", () => socket.emit("store:join", storeId));
    socket.on("order:created", onOrderEvent);
    socket.on("order:status-updated", onOrderEvent);
    return () => { socket.emit("store:leave", storeId); socket.disconnect(); };
  }, [storeId, onOrderEvent]);
}
