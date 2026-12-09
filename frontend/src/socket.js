import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL } from "./api";

// One shared connection for the whole app.
export const socket = io(SOCKET_URL, { reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 1000 });

export function useSocketStatus() {
  const [connected, setConnected] = useState(socket.connected);
  useEffect(() => {
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    socket.on("connect", on);
    socket.on("disconnect", off);
    socket.on("connect_error", off);
    setConnected(socket.connected);
    return () => { socket.off("connect", on); socket.off("disconnect", off); socket.off("connect_error", off); };
  }, []);
  return connected;
}

// storeId empty => listen to every store ("*" room).
// onEvent(type, order): type is "created" | "updated".
export function useStoreSocket(storeId, onEvent) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  useEffect(() => {
    const room = storeId?.trim() || "*";
    const join = () => socket.emit("store:join", room);
    const created = o => handler.current("created", o);
    const updated = o => handler.current("updated", o);
    if (socket.connected) join();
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
}
