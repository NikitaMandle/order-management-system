import mongoose from "mongoose";

const archivedOrderSchema = new mongoose.Schema({
  original_id: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  store_id: { type: String, required: true, index: true },
  items: [{ item_id: String, qty: Number }],
  total_amount: { type: Number, required: true },
  status: { type: String, required: true },
  created_at: { type: Date, required: true, index: true },
  archived_at: { type: Date, default: Date.now }
}, { versionKey: false });

archivedOrderSchema.index({ store_id: 1, created_at: -1 });
export default mongoose.model("ArchivedOrder", archivedOrderSchema);
