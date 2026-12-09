import { useEffect, useState } from "react";
import { NavLink, Route, Routes, Navigate, useLocation, Link } from "react-router-dom";
import { ClipboardList, PlusCircle, ChartNoAxesCombined, Sun, Moon, PackageCheck } from "lucide-react";
import CreateOrder from "./pages/CreateOrder.jsx";
import Orders from "./pages/Orders.jsx";
import Analytics from "./pages/Analytics.jsx";

export default function App() {
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem("theme", theme); } catch {} }, [theme]);

  return <div className="app-shell">
    <header className="header">
      <div className="header-inner">
        <Link to="/orders" className="brand"><div className="brand-mark"><PackageCheck size={20}/></div><b>OrderFlow</b></Link>
        <nav className="nav">
          <NavLink to="/orders"><ClipboardList size={17}/><span>Orders</span></NavLink>
          <NavLink to="/create-order"><PlusCircle size={17}/><span>New order</span></NavLink>
          <NavLink to="/analytics"><ChartNoAxesCombined size={17}/><span>Analytics</span></NavLink>
        </nav>
        <div className="header-actions">
          <button className="icon-btn" onClick={() => setTheme(t => t === "dark" ? "light" : "dark")} aria-label="Toggle dark mode" title="Toggle dark mode">{theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}</button>
          {pathname !== "/create-order" && <Link className="button primary" to="/create-order"><PlusCircle size={16}/><span className="hide-sm">New order</span></Link>}
        </div>
      </div>
    </header>
    <main className="main">
      <Routes><Route path="/" element={<Navigate to="/orders" replace/>}/><Route path="/orders" element={<Orders/>}/><Route path="/create-order" element={<CreateOrder/>}/><Route path="/analytics" element={<Analytics/>}/><Route path="*" element={<Navigate to="/orders" replace/>}/></Routes>
    </main>
  </div>;
}
