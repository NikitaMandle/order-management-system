import "./config/env.js";
import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import orderRoutes from "./routes/order.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const server = http.createServer(app);
const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";
const io = new Server(server, { cors: { origin: allowedOrigin, methods: ["GET", "POST", "PATCH"] } });
app.set("io", io);

app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (req, res) => res.json({ success: true, message: "API is running" }));
app.use("/api/orders", orderRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler);

// "*" = listen to every store (used by the UI when no store filter is set)
const roomFor = id => (id === "*" ? "stores:all" : `store:${id}`);
io.on("connection", socket => {
  socket.on("store:join", storeId => {
    if (typeof storeId === "string" && storeId.trim()) socket.join(roomFor(storeId.trim()));
  });
  socket.on("store:leave", storeId => {
    if (typeof storeId === "string" && storeId.trim()) socket.leave(roomFor(storeId.trim()));
  });
});

const PORT = process.env.PORT || 5000;
await connectDB();
server.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
