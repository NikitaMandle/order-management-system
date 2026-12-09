import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  item_id: { type: String, required: true, trim: true },
  qty: { type: Number, required: true, min: 1 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  store_id: { type: String, required: true, trim: true, index: true },
  items: { type: [itemSchema], required: true, validate: v => v.length > 0 },
  total_amount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ["PLACED", "PREPARING", "COMPLETED"],
    default: "PLACED",
    index: true
  },
  created_at: { type: Date, default: Date.now, index: true }
}, { versionKey: false });

orderSchema.index({ store_id: 1, created_at: -1 });
orderSchema.index({ created_at: 1 });
export default mongoose.model("Order", orderSchema);
