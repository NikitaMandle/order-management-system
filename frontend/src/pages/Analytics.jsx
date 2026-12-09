import { useState, useCallback } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { RefreshCw, Archive } from "lucide-react";
import { api } from "../api";
import { useStoreSocket } from "../socket";
import { useToast } from "../components/Toast";
import Overlay from "../components/Overlay";
import StatCard from "../components/StatCard";
import Skeleton from "../components/Skeleton";

function useAnalytics(path) {
  return useQuery({ queryKey: ["analytics", path], queryFn: async () => (await api.get(`/analytics/${path}`)).data.data });
}
const money = n => `₹${n.toLocaleString("en-IN")}`;

export default function Analytics() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const revenue = useAnalytics("revenue-per-store");
  const daily = useAnalytics("orders-per-day");
  const top = useAnalytics("top-items");
  const [range, setRange] = useState(14);
  const [hover, setHover] = useState(null);
  const [confirm, setConfirm] = useState(false);

  useStoreSocket("", useCallback(() => queryClient.invalidateQueries({ queryKey: ["analytics"] }), [queryClient]));

  const archive = useMutation({
    mutationFn: async () => (await api.post("/orders/archive-old-orders")).data.data,
    onSuccess: r => { toast(r.archivedCount ? `Archived ${r.archivedCount} old orders` : "Nothing to archive - no orders older than 30 days", r.archivedCount ? "success" : "info"); queryClient.invalidateQueries(); setConfirm(false); },
    onError: err => { toast(err.message, "error"); setConfirm(false); }
  });

  const totalRevenue = revenue.data?.reduce((s, r) => s + r.revenue, 0) || 0;
  const totalOrders = revenue.data?.reduce((s, r) => s + r.orders, 0) || 0;
  const loading = revenue.isLoading || daily.isLoading || top.isLoading;
  const error = revenue.error || daily.error || top.error;
  const days = daily.data?.slice(-range) || [];
  const maxDay = Math.max(1, ...days.map(d => d.count));
  const maxRev = Math.max(1, ...(revenue.data || []).map(r => r.revenue));
  const maxQty = Math.max(1, ...(top.data || []).map(t => t.quantity));

  return <section className="page">
    <div className="page-heading"><div><h2>Analytics</h2><p>Revenue, orders and best sellers across all stores. Hover the charts for details.</p></div>
      <div className="head-actions">
        <button className="button secondary" onClick={() => queryClient.invalidateQueries({ queryKey: ["analytics"] })}><RefreshCw size={16}/> Refresh</button>
        <button className="button secondary" onClick={() => setConfirm(true)}><Archive size={16}/> Archive old orders</button>
      </div></div>
    {loading ? <div className="panel"><Skeleton rows={6}/></div> : error ? <div className="error">{error.message}</div> : <>
      <div className="stats-grid"><StatCard label="TOTAL REVENUE" value={money(totalRevenue)} hint="All stores, including archive"/><StatCard label="TOTAL ORDERS" value={totalOrders.toLocaleString("en-IN")} hint="Active + archived"/><StatCard label="STORES" value={revenue.data?.length || 0} hint="Stores with orders"/></div>
      <div className="analytics-grid">
        <div className="panel"><div className="panel-heading"><div><b>Revenue by store</b><small>Share of {money(totalRevenue)}</small></div></div>
          {revenue.data?.length ? revenue.data.map(r => <div className="hbar" key={r.store_id} onMouseEnter={() => setHover(`${r.store_id}: ${money(r.revenue)} from ${r.orders} orders (${Math.round(r.revenue / totalRevenue * 100)}%)`)} onMouseLeave={() => setHover(null)}>
            <span>{r.store_id}</span><div className="bar-track"><i style={{ width: `${Math.max(3, r.revenue / maxRev * 100)}%` }}/></div><b>{money(r.revenue)}</b></div>) : <p className="muted">No revenue data yet.</p>}</div>
        <div className="panel"><div className="panel-heading"><div><b>Top 5 selling items</b><small>Quantity sold</small></div></div>
          {top.data?.length ? top.data.map((t, i) => <div className="hbar" key={t.item_id} onMouseEnter={() => setHover(`${t.item_id}: ${t.quantity} units sold`)} onMouseLeave={() => setHover(null)}>
            <span><i className="rank">{i + 1}</i>{t.item_id}</span><div className="bar-track"><i style={{ width: `${Math.max(3, t.quantity / maxQty * 100)}%` }}/></div><b>{t.quantity}</b></div>) : <p className="muted">No item data yet.</p>}</div>
      </div>
      <div className="panel daily-panel">
        <div className="panel-heading"><div><b>Orders per day</b><small>{hover || "Hover a bar for the exact count"}</small></div>
          <div className="chips">{[7, 14, 30].map(r => <button key={r} className={`chip ${range === r ? "active" : ""}`} onClick={() => setRange(r)}>{r}D</button>)}</div></div>
        {days.length ? <div className="vchart">{days.map(d => <div key={d.date} className="vcol" onMouseEnter={() => setHover(`${d.date}: ${d.count} order${d.count > 1 ? "s" : ""}`)} onMouseLeave={() => setHover(null)}>
          <b>{d.count}</b><i style={{ height: `${Math.max(4, d.count / maxDay * 100)}%` }}/><span>{d.date.slice(5)}</span></div>)}</div> : <p className="muted">No daily data yet.</p>}
      </div>
    </>}
    {confirm && <Overlay title="Archive old orders?" side="modal" onClose={() => setConfirm(false)}>
      <div className="detail"><p>Orders older than 30 days will move to the archive. They still count in analytics.</p>
        <div className="form-actions"><button className="button secondary" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="button primary" disabled={archive.isPending} onClick={() => archive.mutate()}>{archive.isPending ? "Archiving..." : "Archive now"}</button></div></div>
    </Overlay>}
  </section>;
}
