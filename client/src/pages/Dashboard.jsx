import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
import { useToast } from '../context/ToastContext';
import NoteCard from '../components/NoteCard';

export default function Dashboard() {
  const { user } = useAuth();
  const { notes, refresh, remove, update } = useNotes();
  const toast = useToast();

  useEffect(() => {
    refresh({ limit: 3 });
  }, []);

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  async function del(n) {
    if (confirm(`Delete “${n.title}”?`)) {
      await remove(n._id);
      await refresh({ limit: 3 });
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
    await refresh({ limit: 3 });
    toast(n.isPinned ? 'Note unpinned' : 'Note pinned');
  }

  return (
    <div className="page">
      <div className="welcome">
        <div>
          <span className="eyebrow">YOUR STUDY SPACE</span>
          <h1>
            {hello}, {user?.name?.split(' ')[0] || 'Friend'} <span className="wave">✦</span>
          </h1>
          <p>Ready to make a little progress today?</p>
        </div>
        <Link className="button primary" to="/app/notes">
          ＋ New note
        </Link>
      </div>

      <div className="hero-card">
        <div>
          <span className="eyebrow light">A THOUGHTFUL WAY TO STUDY</span>
          <h2>
            Small notes.<br />
            <em>Big understanding.</em>
          </h2>
          <p>Turn what you’ve learned into knowledge that sticks.</p>
          <Link to="/app/notes" className="button lightbutton">
            Explore your notes <span>→</span>
          </Link>
        </div>
        <div className="hero-art">
          <div className="orbit orbit1" />
          <div className="orbit orbit2" />
          <div className="hero-book">✧</div>
          <span className="floatcard fc1">✦ &nbsp; Keep learning</span>
          <span className="floatcard fc2">✓ &nbsp; One step at a time</span>
        </div>
      </div>

      <div className="sectionhead">
        <div>
          <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
          <h2>Recent notes</h2>
        </div>
        <Link to="/app/notes" className="textlink">
          View all notes →
        </Link>
      </div>

      {notes.length ? (
        <div className="notes-grid">
          {notes.slice(0, 3).map((n) => (
            <NoteCard key={n._id} note={n} onDelete={del} onPin={pin} />
          ))}
        </div>
      ) : (
        <div className="empty compact">
          <div className="emptyart">▤</div>
          <h2>Make this space yours</h2>
          <p>Add your first note and your study library will appear here.</p>
          <Link className="button primary" to="/app/notes">
            Create a note
          </Link>
        </div>
      )}
    </div>
  );
}
