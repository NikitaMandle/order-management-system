
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL } from "./api";

// Use same Render domain in production
const socketUrl =
  SOCKET_URL || window.location.origin;

// One shared Socket.IO connection
export const socket = io(socketUrl, {
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  timeout: 20000,
  transports: ["websocket", "polling"]
});

// Check connection status
export function useSocketStatus() {
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const on = () => setConnected(true);
    const off = () => setConnected(false);

    socket.on("connect", on);
    socket.on("disconnect", off);
    socket.on("connect_error", off);

    setConnected(socket.connected);

    return () => {
      socket.off("connect", on);
      socket.off("disconnect", off);
      socket.off("connect_error", off);
    };
  }, []);

  return connected;
}

// Join store room and listen for order events
export function useStoreSocket(storeId, onEvent) {
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    const room = storeId?.trim() || "*";

    const join = () => {
      socket.emit("store:join", room);
    };

    const created = (order) => {
      handler.current("created", order);
    };

    const updated = (order) => {
      handler.current("updated", order);
    };

    if (socket.connected) {
      join();
    }

    socket.on("connect", join);
    socket.on("order:created", created);
    socket.on("order:status-updated", updated);

    return () => {
      socket.emit("store:leave", room);

      socket.off("connect", join);
      socket.off("order:created", created);
      socket.off("order:status-updated", updated);
    };
  }, [storeId]);

  return socket;
}
