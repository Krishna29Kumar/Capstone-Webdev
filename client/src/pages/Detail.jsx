import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { notesApi } from '../api/notes.api';
import { useToast } from '../context/ToastContext';
import AIPanel from '../components/AIPanel';

export default function Detail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [note, setNote] = useState(null);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', tags: '' });
  const [saveErr, setSaveErr] = useState('');
  const [isBlurActive, setIsBlurActive] = useState(false);

  useEffect(() => {
    notesApi
      .get(id)
      .then((d) => {
        setNote(d.item);
        setForm({
          title: d.item.title,
          content: d.item.content,
          tags: (d.item.tags || []).join(', '),
        });
      })
      .catch((e) => setErr(e.message));
  }, [id]);

  async function handleSave(e) {
    e.preventDefault();
    setSaveErr('');
    try {
      const data = {
        title: form.title,
        content: form.content,
        tags: form.tags
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      };
      const res = await notesApi.update(id, data);
      setNote(res.item);
      setEditing(false);
      toast('Note updated');
    } catch (e) {
      setSaveErr(e.message);
    }
  }

  async function handleDelete() {
    if (confirm(`Delete “${note.title}”?`)) {
      try {
        await notesApi.remove(id);
        toast('Note deleted');
        nav('/app/notes');
      } catch (e) {
        toast(e.message);
      }
    }
  }

  if (err) {
    return (
      <div className="page">
        <Link to="/app/notes" className="backlink">
          ← Notes
        </Link>
        <div className="empty">
          <h2>{err}</h2>
        </div>
      </div>
    );
  }

  if (!note) return <div className="center">Loading note…</div>;

  return (
    <div className="page">
      <div className="detail-header-row">
        <Link to="/app/notes" className="backlink">
          ← All notes
        </Link>
        <div className="detail-actions">
          <button
            className="button secondary small"
            onClick={() => {
              setEditing(!editing);
              setSaveErr('');
            }}
          >
            {editing ? 'Cancel' : 'Edit note'}
          </button>
          <button className="button secondary small" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <article className={`note-detail ${isBlurActive ? 'blurred-note' : ''}`}>
          {isBlurActive && (
            <div className="blur-overlay-banner">
              <span className="blur-icon">🔒</span>
              <div>
                <strong>Practice Mode Active</strong>
                <p>
                  Notes are hidden so you can test what you remember. Submit your practice answers
                  on the right to unblur and review!
                </p>
              </div>
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSave} className="detail-edit-form">
              <label>
                Title
                <input
                  required
                  maxLength="140"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </label>
              <label>
                Content
                <textarea
                  required
                  maxLength="50000"
                  rows="12"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                />
              </label>
              <label>
                Tags <small>(comma separated)</small>
                <input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </label>
              {saveErr && <div className="errorbox">{saveErr}</div>}
              <div className="modalactions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
                <button className="button primary">Save changes</button>
              </div>
            </form>
          ) : (
            <>
              <div className="detail-meta">
                <div className="tagrow">
                  {note.tags && note.tags.length > 0 ? (
                    note.tags.map((t) => (
                      <span className="tag" key={t}>
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="tag">STUDY NOTE</span>
                  )}
                </div>
                <small>Updated {new Date(note.updatedAt).toLocaleDateString()}</small>
              </div>
              <h1 className="detail-title">{note.title}</h1>
              <div className="detail-content">{note.content}</div>
            </>
          )}
        </article>
        <AIPanel
          note={note}
          onPracticeStateChange={(active) => setIsBlurActive(active)}
        />
      </div>
    </div>
  );
}
