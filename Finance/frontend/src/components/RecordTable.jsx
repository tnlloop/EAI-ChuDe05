import { useMemo, useState } from 'react';
import config from '../config.js';

export default function RecordTable({ items, loading, onAdd }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const { columns, filter: filterCfg, page } = config;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((row) => {
      if (filter && filterCfg.get(row) !== filter) return false;
      if (!q) return true;
      return columns.some((c) => String(c.value(row)).toLowerCase().includes(q));
    });
  }, [items, query, filter, columns, filterCfg]);

  const hasFilter = query.trim() || filter;

  return (
    <section className="card">
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Tìm theo tên, mã hoặc học phần"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Tìm kiếm"
        />
        <select className="filter" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={filterCfg.allLabel}>
          <option value="">{filterCfg.allLabel}</option>
          {filterCfg.options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <span className="result-count">{rows.length} {page.itemName}</span>
      </div>

      {rows.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[config.idField]}>
                  {columns.map((c) => {
                    const text = c.value(row);
                    return (
                      <td key={c.label} className={c.muted ? 'muted' : c.strong ? 'strong' : undefined}>
                        {c.tone ? <span className={`status status-${c.tone(row)}`}>{text}</span> : text}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {loading && <div className="empty"><p>Đang tải dữ liệu…</p></div>}

      {!loading && rows.length === 0 && (
        <div className="empty">
          {hasFilter ? (
            <>
              <strong>Không tìm thấy kết quả phù hợp</strong>
              <p>Hãy thử từ khoá khác hoặc bỏ bộ lọc.</p>
              <button className="btn" onClick={() => { setQuery(''); setFilter(''); }}>Xoá bộ lọc</button>
            </>
          ) : (
            <>
              <strong>{page.emptyTitle}</strong>
              <p>{page.emptyText}</p>
              <button className="btn btn-primary" onClick={onAdd}>{page.addLabel}</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
