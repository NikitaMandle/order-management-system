import "./config/env.js";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Order from "./models/Order.js";

await connectDB();
const count = await Order.countDocuments();
if (!count) {
  await Order.insertMany([
    { store_id: "STORE-001", items: [{ item_id: "ITEM-101", qty: 2 }, { item_id: "ITEM-102", qty: 1 }], total_amount: 450 },
    { store_id: "STORE-001", items: [{ item_id: "ITEM-103", qty: 3 }], total_amount: 600 },
    { store_id: "STORE-002", items: [{ item_id: "ITEM-101", qty: 1 }], total_amount: 150 }
  ]);
  console.log("Sample orders inserted");
} else console.log("Orders already exist; seed skipped");
await mongoose.disconnect();
