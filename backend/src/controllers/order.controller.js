import * as service from "../services/order.service.js";
import { createOrderSchema, statusSchema } from "../validation/order.validation.js";

export async function createOrder(req, res) {
  const payload = createOrderSchema.parse(req.body);
  const order = await service.createOrder(payload);
  req.app.get("io").to(`store:${order.store_id}`).to("stores:all").emit("order:created", order);
  res.status(201).json({ success: true, data: order });
}

export async function getOrders(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || "10", 10)));
  const status = req.query.status;
  if (status && !["PLACED", "PREPARING", "COMPLETED"].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid status filter" });
  }
  const data = await service.listOrders({ store_id: req.query.store_id, page, limit, status });
  res.json({ success: true, data });
}

export async function updateOrderStatus(req, res) {
  const { status } = statusSchema.parse(req.body);
  const order = await service.updateOrderStatus(req.params.id, status);
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  req.app.get("io").to(`store:${order.store_id}`).to("stores:all").emit("order:status-updated", order);
  res.json({ success: true, data: order });
}

export async function archiveOrders(req, res) {
  const result = await service.archiveOldOrders();
  res.json({ success: true, data: result });
}
