import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Minus, Trash2 } from "lucide-react";
import { api } from "../api";
import { useToast } from "../components/Toast";

const STORES = ["STORE-001", "STORE-002", "STORE-003"];
const CATALOG = [{ id: "ITEM-101", price: 150 }, { id: "ITEM-102", price: 150 }, { id: "ITEM-103", price: 200 }];
let counter = 0;
const blank = (item_id = "", price = "") => ({ key: ++counter, item_id, qty: 1, price, custom: false });
const money = n => `₹${n.toLocaleString("en-IN")}`;

export default function CreateOrder() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [storeId, setStoreId] = useState("STORE-001");
  const [items, setItems] = useState([blank("ITEM-101", 150)]);
  const [customStore, setCustomStore] = useState(false);
  const known = useQuery({ queryKey: ["analytics", "revenue-per-store"], queryFn: async () => (await api.get("/analytics/revenue-per-store")).data.data });
  const storeOptions = [...new Set([...STORES, ...(known.data || []).map(s => s.store_id)])].sort();

  const total = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
  const valid = storeId.trim() && items.every(i => i.item_id.trim() && Number.isInteger(Number(i.qty)) && Number(i.qty) >= 1 && i.price !== "" && Number(i.price) >= 0);

  const mutation = useMutation({
    mutationFn: async payload => (await api.post("/orders", payload)).data.data,
    onSuccess: o => { queryClient.invalidateQueries({ queryKey: ["orders"] }); queryClient.invalidateQueries({ queryKey: ["order-counts"] }); toast(`Order placed in ${o.store_id}`, "success"); navigate("/orders"); }
  });

  const update = (key, patch) => setItems(list => list.map(i => i.key === key ? { ...i, ...patch } : i));
  const addPreset = c => setItems(list => {
    const existing = list.find(i => i.item_id === c.id);
    if (existing) return list.map(i => i === existing ? { ...i, qty: Number(i.qty) + 1 } : i);
    if (list.length === 1 && !list[0].item_id) return [blank(c.id, c.price)];
    return [...list, blank(c.id, c.price)];
  });
  const submit = e => {
    e.preventDefault();
    if (!valid) return;
    mutation.mutate({ store_id: storeId.trim(), items: items.map(i => ({ item_id: i.item_id.trim(), qty: Number(i.qty) })), total_amount: total });
  };

  return <section className="page">
    <div className="page-heading"><div><h2>Create a new order</h2><p>Pick a store, add items and the total updates as you go.</p></div></div>
    <form className="create-grid" onSubmit={submit}>
      <div className="panel form-panel">
        <div className="section-title"><div className="step">01</div><div><b>Store</b><small>Which store is this order for?</small></div></div>
        <label>Store
          <select value={customStore ? "__new__" : storeId} onChange={e => { if (e.target.value === "__new__") { setCustomStore(true); setStoreId(""); } else { setCustomStore(false); setStoreId(e.target.value); } }}>
            {storeOptions.map(st => <option key={st} value={st}>{st}</option>)}
            <option value="__new__">+ Add new store...</option>
          </select></label>
        {customStore && <label>New store ID<input value={storeId} onChange={e => setStoreId(e.target.value)} placeholder="e.g. STORE-004" maxLength={100} autoFocus/></label>}

        <div className="section-title"><div className="step">02</div><div><b>Items</b><small>Pick a product from the list or add a custom item</small></div></div>
        {items.map(i => <div className="item-row" key={i.key}>
          {i.custom
            ? <input value={i.item_id} onChange={e => update(i.key, { item_id: e.target.value })} placeholder="Custom item ID" required maxLength={100} autoFocus/>
            : <select value={i.item_id} required onChange={e => { if (e.target.value === "__custom__") update(i.key, { custom: true, item_id: "", price: "" }); else { const c = CATALOG.find(x => x.id === e.target.value); update(i.key, { item_id: e.target.value, price: c ? c.price : "" }); } }}>
                <option value="" disabled>Select item</option>
                {CATALOG.map(c => <option key={c.id} value={c.id}>{c.id} - {money(c.price)}</option>)}
                <option value="__custom__">Custom item...</option>
              </select>}
          <div className="qty">
            <button type="button" onClick={() => update(i.key, { qty: Math.max(1, Number(i.qty) - 1) })} aria-label="Decrease"><Minus size={14}/></button>
            <input type="number" min="1" max="10000" value={i.qty} onChange={e => update(i.key, { qty: e.target.value })} required/>
            <button type="button" onClick={() => update(i.key, { qty: Math.min(10000, Number(i.qty) + 1) })} aria-label="Increase"><Plus size={14}/></button>
          </div>
          <input type="number" min="0" step="0.01" value={i.price} onChange={e => update(i.key, { price: e.target.value })} placeholder="Unit ₹" required/>
          <b className="line-total">{money((Number(i.qty) || 0) * (Number(i.price) || 0))}</b>
          <button type="button" className="icon-btn danger" disabled={items.length === 1} onClick={() => setItems(l => l.filter(x => x.key !== i.key))} aria-label="Remove item"><Trash2 size={16}/></button>
        </div>)}
        <button type="button" className="button secondary add-row" onClick={() => setItems(l => [...l, blank()])}><Plus size={15}/> Add another item</button>
      </div>

      <aside className="panel summary">
        <b>Order summary</b>
        <small>{storeId.trim() || "No store selected"}</small>
        <ul>{items.filter(i => i.item_id.trim()).map(i => <li key={i.key}><span>{i.item_id} × {i.qty || 0}</span><b>{money((Number(i.qty) || 0) * (Number(i.price) || 0))}</b></li>)}</ul>
        <div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div>
        {mutation.isError && <div className="error">{mutation.error.message}</div>}
        <button className="button primary" disabled={!valid || mutation.isPending}>{mutation.isPending ? "Creating..." : "Place order"}</button>
        {!valid && <small className="muted">Fill every item's ID, quantity and price to continue.</small>}
      </aside>
    </form>
  </section>;
}
