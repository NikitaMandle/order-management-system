import mongoose from "mongoose";
import Order from "../models/Order.js";
import ArchivedOrder from "../models/ArchivedOrder.js";

export async function createOrder(payload) {
  return Order.create(payload);
}

export async function listOrders({ store_id, page, limit, status }) {
  const filter = {};
  if (store_id) filter.store_id = store_id;
  if (status) filter.status = status;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ created_at: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter)
  ]);
  return { orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function updateOrderStatus(id, status) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Order.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
}

export async function archiveOldOrders() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const oldOrders = await Order.find({ created_at: { $lt: cutoff } }).lean();
  if (!oldOrders.length) return { archivedCount: 0 };

  const session = await mongoose.startSession();
  let archivedCount = 0;
  try {
    await session.withTransaction(async () => {
      const docs = oldOrders.map(o => ({
        original_id: o._id, store_id: o.store_id, items: o.items,
        total_amount: o.total_amount, status: o.status, created_at: o.created_at
      }));
      const result = await ArchivedOrder.insertMany(docs, { session, ordered: false });
      const ids = oldOrders.map(o => o._id);
      const deleted = await Order.deleteMany({ _id: { $in: ids } }, { session });
      archivedCount = deleted.deletedCount ?? result.length;
    });
  } finally {
    await session.endSession();
  }
  return { archivedCount, cutoff };
}
