import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const POLL_MS = 5000;

/** Tải danh sách bản ghi và tự cập nhật định kỳ để luôn thấy dữ liệu mới. */
export default function useBackend() {
  const [items, setItems] = useState([]);
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const res = await api.list();
      if (!mounted.current) return;
      setItems([...res.items].reverse()); // mới nhất lên đầu
      setOnline(true);
    } catch {
      if (mounted.current) setOnline(false);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    refresh();
    const t = setInterval(refresh, POLL_MS);
    return () => {
      mounted.current = false;
      clearInterval(t);
    };
  }, [refresh]);

  return { items, online, loading, refresh };
}
