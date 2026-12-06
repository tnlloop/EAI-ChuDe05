import { useCallback, useState } from 'react';
import config from './config.js';
import useBackend from './hooks/useBackend.js';
import Header from './components/Header.jsx';
import StatCards from './components/StatCards.jsx';
import RecordTable from './components/RecordTable.jsx';
import RecordDialog from './components/RecordDialog.jsx';
import Toasts from './components/Toasts.jsx';

export default function App() {
  const { items, online, loading, refresh } = useBackend();
  const [adding, setAdding] = useState(false);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((text) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const saved = (message) => {
    setAdding(false);
    notify(message);
    refresh();
  };

  return (
    <div className="app">
      <Header />

      <main className="container">
        <div className="page-head">
          <div>
            <h1>{config.page.title}</h1>
            <p>{config.page.description}</p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => setAdding(true)} disabled={!online}>
            + {config.page.addLabel}
          </button>
        </div>

        {!online && (
          <div className="alert alert-error" role="alert">
            Hệ thống tạm thời không khả dụng. Dữ liệu sẽ tự cập nhật khi kết nối trở lại.
          </div>
        )}

        <StatCards items={items} />
        <RecordTable items={items} loading={loading} onAdd={() => setAdding(true)} />
      </main>

      {adding && <RecordDialog items={items} onClose={() => setAdding(false)} onSaved={saved} />}
      <Toasts toasts={toasts} />
    </div>
  );
}
