import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ordersPerDay, revenuePerStore, topSellingItems } from "../controllers/analytics.controller.js";

const router = Router();
router.get("/orders-per-day", asyncHandler(ordersPerDay));
router.get("/revenue-per-store", asyncHandler(revenuePerStore));
router.get("/top-items", asyncHandler(topSellingItems));
export default router;
