export default function Skeleton({ rows = 5 }) {
  return <div className="skeleton-list">{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton"/>)}</div>;
}
