import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Auth({ register = false }) {
  const { login, register: signup } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setErr('');
  }, [register]);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (form.password.length < 8) {
      return setErr('Use at least 8 characters for your password.');
    }
    setBusy(true);
    try {
      await (register ? signup(form) : login(form));
      nav(loc.state?.from?.pathname || '/app', { replace: true });
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authpage">
      <Link to="/" className="brand">
        <span className="brandmark">✦</span> studybuddy
      </Link>
      <section className="authcard">
        <div className="authglyph">✧</div>
        <span className="eyebrow">YOUR FOCUS STARTS HERE</span>
        <h1>{register ? 'Create your space' : 'Welcome back'}</h1>
        <p>
          {register
            ? 'A calmer way to turn notes into progress.'
            : 'Pick up right where your curiosity left off.'}
        </p>
        <form onSubmit={submit}>
          {register && (
            <label>
              Your name
              <input
                required
                maxLength="80"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Alex Morgan"
              />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <div className="passrow">
              <input
                required
                minLength="8"
                type={show ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 8 characters"
              />
              <button type="button" className="textbutton" onClick={() => setShow(!show)}>
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
          {err && <div className="errorbox">{err}</div>}
          <button className="button primary wide" disabled={busy}>
            {busy ? 'One moment…' : register ? 'Create account' : 'Sign in'} <span>→</span>
          </button>
        </form>
        <div className="authswitch">
          {register ? 'Already have an account?' : 'New to StudyBuddy?'}{' '}
          <Link to={register ? '/login' : '/register'}>
            {register ? 'Sign in' : 'Create an account'}
          </Link>
        </div>
      </section>
      <div className="authnote">✦　A little progress, every day.</div>
    </div>
  );
}
