import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createOrder, getOrders, updateOrderStatus, archiveOrders } from "../controllers/order.controller.js";

const router = Router();
router.post("/", asyncHandler(createOrder));
router.get("/", asyncHandler(getOrders));
router.patch("/:id/status", asyncHandler(updateOrderStatus));
router.post("/archive-old-orders", asyncHandler(archiveOrders));
export default router;
