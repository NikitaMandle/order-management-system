import { z } from "zod";

export const createOrderSchema = z.object({
  store_id: z.string().trim().min(1).max(100),
  items: z.array(z.object({
    item_id: z.string().trim().min(1).max(100),
    qty: z.number().int().positive().max(10000)
  })).min(1),
  total_amount: z.number().finite().nonnegative()
});

export const statusSchema = z.object({
  status: z.enum(["PLACED", "PREPARING", "COMPLETED"])
});
