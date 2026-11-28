import React, { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/app" className="brand">
          <span className="brandmark">✦</span> studybuddy
        </Link>
        <div className="navlabel">WORKSPACE</div>
        <NavLink to="/app" end>
          ⌂　Overview
        </NavLink>
        <NavLink to="/app/notes">▤　My notes</NavLink>
        <NavLink to="/app/history">◷　AI history</NavLink>
        {user?.role === 'admin' && <NavLink to="/admin">✧　Admin</NavLink>}
        <div className="sidebottom">
          <button className="ghost" onClick={toggle}>
            {theme === 'dark' ? '☀' : '◐'}　Appearance
          </button>
          <div className="profile">
            <div className="avatar">{user?.name ? user.name[0] : 'U'}</div>
            <div>
              <b>{user?.name}</b>
              <small>{user?.role}</small>
            </div>
            <button className="iconbutton" aria-label="Sign out" onClick={logout}>
              ↗
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="mobilebar">
          <Link to="/app" className="brand">
            ✦ studybuddy
          </Link>
          <div className="mobilebar-actions">
            <button
              className="ghost"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
            <button className="ghost" onClick={logout}>
              Sign out
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav className="mobilenav">
            <NavLink to="/app" end onClick={() => setMobileMenuOpen(false)}>
              ⌂　Overview
            </NavLink>
            <NavLink to="/app/notes" onClick={() => setMobileMenuOpen(false)}>
              ▤　My notes
            </NavLink>
            <NavLink to="/app/history" onClick={() => setMobileMenuOpen(false)}>
              ◷　AI history
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" onClick={() => setMobileMenuOpen(false)}>
                ✧　Admin
              </NavLink>
            )}
            <button
              className="ghost mobilenav-btn"
              onClick={() => {
                toggle();
                setMobileMenuOpen(false);
              }}
            >
              {theme === 'dark' ? '☀' : '◐'}　Appearance
            </button>
          </nav>
        )}

        <Outlet />
      </main>
    </div>
  );
}
