import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient, useMutation, keepPreviousData } from "@tanstack/react-query";
import { RefreshCw, Store, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { api } from "../api";
import { useStoreSocket } from "../socket";
import { useDebounced } from "../hooks/useDebounced";
import { useToast } from "../components/Toast";
import Overlay from "../components/Overlay";
import StatCard from "../components/StatCard";
import Skeleton from "../components/Skeleton";
import { timeAgo } from "../utils";

const STATUSES = ["PLACED", "PREPARING", "COMPLETED"];
const shortId = id => `#${id.slice(-7).toUpperCase()}`;

export default function Orders() {
  const [store, setStore] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [flash, setFlash] = useState({});
  const mine = useRef(new Set());
  const toast = useToast();
  const queryClient = useQueryClient();
  const q = useDebounced(store.trim());
  const searchRef = useRef(null);
  const stores = useQuery({ queryKey: ["analytics", "revenue-per-store"], queryFn: async () => (await api.get("/analytics/revenue-per-store")).data.data });
  useEffect(() => {
    const onKey = e => { if (e.key === "/" && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) { e.preventDefault(); searchRef.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const counts = useQuery({
    queryKey: ["order-counts", q],
    queryFn: async () => {
      const r = await Promise.all(STATUSES.map(st => api.get("/orders", { params: { store_id: q || undefined, status: st, page: 1, limit: 1 } })));
      return Object.fromEntries(STATUSES.map((st, i) => [st, r[i].data.data.pagination.total]));
    },
    placeholderData: keepPreviousData
  });
  const c = counts.data || {};
  const all = STATUSES.reduce((n, st) => n + (c[st] || 0), 0);

  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["orders", q, status, page],
    queryFn: async () => (await api.get("/orders", { params: { store_id: q || undefined, status: status || undefined, page, limit: 10 } })).data.data,
    placeholderData: keepPreviousData
  });

  const onLive = useCallback((type, order) => {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["order-counts"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
    setFlash(f => ({ ...f, [order._id]: true }));
    setTimeout(() => setFlash(f => { const n = { ...f }; delete n[order._id]; return n; }), 2000);
    if (mine.current.delete(order._id)) return; // our own change, already toasted
    toast(type === "created" ? `New order ${shortId(order._id)} in ${order.store_id}` : `${shortId(order._id)} is now ${order.status}`, "info");
  }, [queryClient, toast]);
  useStoreSocket(q, onLive);

  const mutation = useMutation({
    mutationFn: async ({ id, status }) => (await api.patch(`/orders/${id}/status`, { status })).data.data,
    onMutate: async ({ id, status }) => {
      mine.current.add(id);
      await queryClient.cancelQueries({ queryKey: ["orders"] });
      const prev = queryClient.getQueriesData({ queryKey: ["orders"] });
      queryClient.setQueriesData({ queryKey: ["orders"] }, old => old?.orders && { ...old, orders: old.orders.map(o => o._id === id ? { ...o, status } : o) });
      return { prev };
    },
    onError: (err, v, ctx) => { mine.current.delete(v.id); ctx?.prev.forEach(([k, d]) => queryClient.setQueryData(k, d)); toast(err.message, "error"); },
    onSuccess: o => toast(`${shortId(o._id)} moved to ${o.status}`, "success"),
    onSettled: () => { queryClient.invalidateQueries({ queryKey: ["orders"] }); queryClient.invalidateQueries({ queryKey: ["order-counts"] }); }
  });

  const pagination = data?.pagination;
  const selected = data?.orders.find(o => o._id === selectedId);
  const change = (id, next) => mutation.mutate({ id, status: next });
  const copyId = async id => { try { await navigator.clipboard.writeText(id); toast("Order ID copied", "success"); } catch { toast("Could not copy", "error"); } };

  return <section className="page">
    <div className="page-heading"><div><h2>Orders</h2><p>Filter by store or status. Click any row for details. Change a status right from the table.</p></div>
      <button className="button secondary" onClick={() => { refetch(); counts.refetch(); }}><RefreshCw size={16} className={isFetching ? "spin" : ""}/> Refresh</button></div>

    <div className="stats-grid four">
      <StatCard label="All orders" value={all} onClick={() => { setStatus(""); setPage(1); }} active={status === ""}/>
      <StatCard label="Placed" value={c.PLACED ?? 0} tone="placed" onClick={() => { setStatus("PLACED"); setPage(1); }} active={status === "PLACED"}/>
      <StatCard label="Preparing" value={c.PREPARING ?? 0} tone="preparing" onClick={() => { setStatus("PREPARING"); setPage(1); }} active={status === "PREPARING"}/>
      <StatCard label="Completed" value={c.COMPLETED ?? 0} tone="completed" onClick={() => { setStatus("COMPLETED"); setPage(1); }} active={status === "COMPLETED"}/>
    </div>

    <div className="toolbar panel">
      <div className="search-box"><Store size={17}/>
        <select ref={searchRef} value={store} onChange={e => { setStore(e.target.value); setPage(1); }} aria-label="Filter by store">
          <option value="">All stores</option>
          {(stores.data || []).map(st => <option key={st.store_id} value={st.store_id}>{st.store_id}</option>)}
        </select></div>
      <span className="muted">{pagination?.total ?? 0} {status ? status.toLowerCase() : ""} orders{q ? ` in ${q}` : ""}</span>
    </div>

    <div className="panel table-panel">
      {isLoading ? <Skeleton rows={6}/> : isError ? <div className="error">{error.message}</div> : !data.orders.length ? <div className="empty"><b>No orders found</b><p>{q || status ? "Try a different store or status." : "Place your first order to get started."}</p>{q || status ? <button className="button secondary" onClick={() => { setStore(""); setStatus(""); }}>Clear filters</button> : <Link className="button primary" to="/create-order">Create order</Link>}</div> :
      <div className="table-wrap"><table><thead><tr><th>ORDER ID</th><th>STORE</th><th>ITEMS</th><th>AMOUNT</th><th>PLACED</th><th>STATUS</th></tr></thead><tbody>
      {data.orders.map(o => <tr key={o._id} className={`row-click ${flash[o._id] ? "flash" : ""}`} onClick={() => setSelectedId(o._id)}>
        <td className="id-cell">{shortId(o._id)}</td><td>{o.store_id}</td>
        <td>{o.items.map(i => `${i.item_id} × ${i.qty}`).join(", ")}</td>
        <td className="amount">₹{o.total_amount.toLocaleString("en-IN")}</td>
        <td title={new Date(o.created_at).toLocaleString()}>{timeAgo(o.created_at)}</td>
        <td onClick={e => e.stopPropagation()}>
          <select className={`status-select ${o.status.toLowerCase()}`} value={o.status} disabled={mutation.isPending} onChange={e => change(o._id, e.target.value)} aria-label="Change order status">
            {STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
          </select></td>
      </tr>)}
      </tbody></table></div>}
      <div className="pagination"><span>Page {pagination?.page || 1} of {Math.max(1, pagination?.pages || 1)}</span>
        <div><button disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16}/></button><button disabled={!pagination || page >= pagination.pages} onClick={() => setPage(p => p + 1)}><ChevronRight size={16}/></button></div></div>
    </div>

    {selected && <Overlay title={`Order ${shortId(selected._id)}`} onClose={() => setSelectedId(null)}>
      <div className="detail">
        <div className="detail-grid"><span>Store</span><b>{selected.store_id}</b><span>Created</span><b>{new Date(selected.created_at).toLocaleString()}</b><span>Total</span><b>₹{selected.total_amount.toLocaleString("en-IN")}</b></div>
        <h4>Status</h4>
        <div className="stepper">{STATUSES.map((s, i) => { const cur = STATUSES.indexOf(selected.status);
          return <button key={s} className={`step-btn ${i < cur ? "done" : ""} ${i === cur ? "current" : ""}`} disabled={mutation.isPending || i === cur} onClick={() => change(selected._id, s)}><i>{i + 1}</i>{s}</button>; })}</div>
        <h4>Items</h4>
        <ul className="detail-items">{selected.items.map(i => <li key={i.item_id}><span>{i.item_id}</span><b>× {i.qty}</b></li>)}</ul>
        <button className="button secondary" onClick={() => copyId(selected._id)}><Copy size={15}/> Copy full order ID</button>
      </div>
    </Overlay>}
  </section>;
}
