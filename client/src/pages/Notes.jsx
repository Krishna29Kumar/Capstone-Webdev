import React, { useEffect, useState } from 'react';
import { useNotes } from '../context/NotesContext';
import { useToast } from '../context/ToastContext';
import NoteCard from '../components/NoteCard';

export default function Notes() {
  const { notes, refresh, create, update, remove } = useNotes();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState({ title: '', content: '', tags: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      refresh({ q, tag, page, limit: 9 }).then((d) => setPages(d.pages || 1));
    }, 250);
    return () => clearTimeout(t);
  }, [q, tag, page]);

  function handleSearchChange(e) {
    setQ(e.target.value);
    setPage(1); // Reset to page 1 on new search
  }

  function handleTagClick(t) {
    setTag(tag === t ? '' : t);
    setPage(1);
  }

  function openCreateModal() {
    setEditing(null);
    setF({ title: '', content: '', tags: '' });
    setError('');
    setModal(true);
  }

  function openEditModal(n) {
    setEditing(n);
    setF({
      title: n.title,
      content: n.content,
      tags: (n.tags || []).join(', '),
    });
    setError('');
    setModal(true);
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      const data = {
        ...f,
        tags: f.tags
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      };
      if (editing) await update(editing._id, data);
      else await create(data);
      setModal(false);
      setEditing(null);
      setF({ title: '', content: '', tags: '' });
      await refresh({ q, tag, page, limit: 9 });
      toast(editing ? 'Note updated' : 'Note saved');
    } catch (e) {
      setError(e.message);
    }
  }

  async function del(n) {
    if (confirm(`Delete “${n.title}”?`)) {
      await remove(n._id);
      await refresh({ q, tag, page, limit: 9 });
      toast('Note deleted');
    }
  }

  async function pin(n) {
    await update(n._id, {
      title: n.title,
      content: n.content,
      tags: n.tags,
      isPinned: !n.isPinned,
    });
    await refresh({ q, tag, page, limit: 9 });
    toast(n.isPinned ? 'Note unpinned' : 'Note pinned');
  }

  return (
    <div className="page">
      <div className="pagehead">
        <div>
          <span className="eyebrow">YOUR KNOWLEDGE LIBRARY</span>
          <h1>
            My notes <span className="count">{notes.length}</span>
          </h1>
          <p>Keep the ideas worth coming back to.</p>
        </div>
        <button className="button primary" onClick={openCreateModal}>
          ＋ New note
        </button>
      </div>

      <div className="toolbar">
        <div className="search">
          ⌕ <input value={q} onChange={handleSearchChange} placeholder="Search your notes…" />
        </div>
        <div className="tagrow">
          {[...new Set(notes.flatMap((n) => n.tags || []))].slice(0, 8).map((t) => (
            <button
              key={t}
              className={'tag filtertag ' + (tag === t ? 'selected' : '')}
              onClick={() => handleTagClick(t)}
            >
              {t}
            </button>
          ))}
          {tag && (
            <button
              className="textbutton"
              onClick={() => {
                setTag('');
                setPage(1);
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {notes.length ? (
        <div className="notes-grid">
          {notes.map((n) => (
            <NoteCard key={n._id} note={n} onDelete={del} onPin={pin} onEdit={openEditModal} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="emptyart">▤</div>
          <h2>{q || tag ? 'No notes match your filters' : 'Your first note starts here'}</h2>
          <p>
            {q || tag
              ? 'Try clearing the search or tag filters.'
              : 'Save a class note, a big idea, or something you want to remember.'}
          </p>
          {!q && !tag && (
            <button className="button primary" onClick={openCreateModal}>
              Create your first note
            </button>
          )}
        </div>
      )}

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

      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setModal(false);
              setError('');
            }
          }}
        >
          <form className="modal" onSubmit={save}>
            <button
              type="button"
              className="modalclose"
              onClick={() => {
                setModal(false);
                setError('');
              }}
            >
              ×
            </button>
            <span className="eyebrow">CAPTURE AN IDEA</span>
            <h2>{editing ? 'Edit note' : 'New note'}</h2>
            <label>
              Title
              <input
                required
                maxLength="140"
                autoFocus
                value={f.title}
                onChange={(e) => setF({ ...f, title: e.target.value })}
              />
            </label>
            <label>
              Note
              <textarea
                required
                maxLength="50000"
                rows="9"
                value={f.content}
                onChange={(e) => setF({ ...f, content: e.target.value })}
              />
            </label>
            <label>
              Tags <small>optional, comma separated</small>
              <input
                value={f.tags}
                onChange={(e) => setF({ ...f, tags: e.target.value })}
                placeholder="biology, exam prep"
              />
            </label>
            {error && <div className="errorbox">{error}</div>}
            <div className="modalactions">
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setModal(false);
                  setError('');
                }}
              >
                Cancel
              </button>
              <button className="button primary">Save note →</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
