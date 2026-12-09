import Order from "../models/Order.js";
import ArchivedOrder from "../models/ArchivedOrder.js";

const sources = () => [Order, ArchivedOrder];

export async function ordersPerDay(req, res) {
  const storeMatch = req.query.store_id ? { store_id: req.query.store_id } : {};
  const rows = await Promise.all(sources().map(Model => Model.aggregate([
    { $match: storeMatch },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$created_at" } }, count: { $sum: 1 } } }
  ])));
  const combined = new Map();
  rows.flat().forEach(r => combined.set(r._id, (combined.get(r._id) || 0) + r.count));
  res.json({ success: true, data: [...combined].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count })) });
}

export async function revenuePerStore(req, res) {
  const rows = await Promise.all(sources().map(Model => Model.aggregate([
    { $group: { _id: "$store_id", revenue: { $sum: "$total_amount" }, orders: { $sum: 1 } } }
  ])));
  const combined = new Map();
  rows.flat().forEach(r => {
    const current = combined.get(r._id) || { store_id: r._id, revenue: 0, orders: 0 };
    current.revenue += r.revenue; current.orders += r.orders; combined.set(r._id, current);
  });
  res.json({ success: true, data: [...combined.values()].sort((a,b) => b.revenue-a.revenue) });
}

export async function topSellingItems(req, res) {
  const rows = await Promise.all(sources().map(Model => Model.aggregate([
    { $unwind: "$items" },
    { $group: { _id: "$items.item_id", quantity: { $sum: "$items.qty" } } }
  ])));
  const combined = new Map();
  rows.flat().forEach(r => combined.set(r._id, (combined.get(r._id) || 0) + r.quantity));
  res.json({ success: true, data: [...combined].map(([item_id, quantity]) => ({ item_id, quantity })).sort((a,b) => b.quantity-a.quantity).slice(0,5) });
}
