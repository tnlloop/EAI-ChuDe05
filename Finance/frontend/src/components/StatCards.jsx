import config from '../config.js';

export default function StatCards({ items }) {
  return (
    <section className="stats">
      {config.stats(items).map((s) => (
        <div className="stat" key={s.label}>
          <div className="stat-value">{s.value}</div>
          <div className="stat-label">{s.label}</div>
        </div>
      ))}
    </section>
  );
}
