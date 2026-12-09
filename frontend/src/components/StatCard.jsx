export default function StatCard({ label, value, hint, onClick, active, tone }) {
  const Tag = onClick ? "button" : "div";
  return <Tag className={`stat-card ${onClick ? "clickable" : ""} ${active ? "active" : ""} ${tone || ""}`} onClick={onClick}>
    <span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}
  </Tag>;
}
