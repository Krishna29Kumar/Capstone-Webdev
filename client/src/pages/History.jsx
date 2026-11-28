import React, { useEffect, useState } from 'react';
import { aiApi } from '../api/ai.api';
import { http } from '../api/http';
import { useToast } from '../context/ToastContext';

export default function History() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const toast = useToast();

  async function load() {
    try {
      const params = { page, limit: 15 };
      if (filter !== 'all') params.type = filter;
      const d = await aiApi.history(params);
      setItems(d.items || []);
      setPages(d.pages || 1);
      setTotal(d.total || 0);
    } catch (e) {
      toast(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [filter, page]);

  async function remove(id) {
    try {
      await http('/ai/history/' + id, { method: 'DELETE' });
      setItems((prev) => prev.filter((x) => x._id !== id));
      toast('History entry deleted');
      load();
    } catch (e) {
      toast(e.message);
    }
  }

  return (
    <div className="page">
      <div className="pagehead">
        <div>
          <span className="eyebrow">YOUR LEARNING TRAIL</span>
          <h1>
            AI history <span className="count">{total}</span>
          </h1>
          <p>Everything you’ve explored with your study partner.</p>
        </div>
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All activity</option>
          <option value="summary">Summaries</option>
          <option value="questions">Practice questions</option>
        </select>
      </div>

      <div className="panel history-list">
        {items.length ? (
          items.map((x) => (
            <div className="history-row" key={x._id}>
              <span className="history-icon">{x.type === 'summary' ? '✧' : '☷'}</span>
              <div className="history-title">
                <b>{x.type === 'summary' ? 'Summary' : 'Practice questions'}</b>
                <small>
                  {x.note?.title || 'Deleted note'} · {new Date(x.createdAt).toLocaleString()}
                </small>
              </div>
              <span className={`badge ${x.status}`}>{x.status}</span>
              <span className="duration">
                {x.durationMs ? `${(x.durationMs / 1000).toFixed(1)}s` : ''}
              </span>
              <div>
                <button
                  className="textbutton"
                  onClick={() => setOpen(open === x._id ? null : x._id)}
                >
                  {open === x._id ? 'Close' : 'View'}
                </button>
                <button className="textbutton" onClick={() => remove(x._id)}>
                  Delete
                </button>
              </div>
              {open === x._id && (
                <pre className="history-result">{x.response || x.errorMessage}</pre>
              )}
            </div>
          ))
        ) : (
          <div className="empty compact">
            <div className="emptyart">◷</div>
            <h2>Your study trail begins here</h2>
            <p>Generated summaries and practice sets will appear here.</p>
          </div>
        )}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <button
            className="button secondary small"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            ← Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            className="button secondary small"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
