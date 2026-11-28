import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { http } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Admin() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [daily, setDaily] = useState([]);
  const [users, setUsers] = useState([]);
  const [rows, setRows] = useState([]);
  const [range, setRange] = useState({ from: '', to: '' });

  async function load() {
    try {
      const activeRange = {};
      if (range.from) activeRange.from = range.from;
      if (range.to) activeRange.to = range.to;

      const [s, d, u, r] = await Promise.all([
        adminApi.overview(),
        adminApi.daily(),
        adminApi.users(),
        adminApi.perDay(activeRange),
      ]);
      setStats(s.stats);
      setDaily(d.items || []);
      setUsers(u.items || []);
      setRows(r.items || []);
    } catch (err) {
      toast(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const chartData = daily.slice(-30);
  const max = Math.max(1, ...chartData.map((x) => x.count));
  const points =
    chartData.length > 0
      ? chartData
          .map(
            (d, i) =>
              `${chartData.length < 2 ? 360 : (i * 720) / (chartData.length - 1)},${
                155 - (d.count / max) * 130
              }`
          )
          .join(' ')
      : '';

  return (
    <div className="page">
      <div className="pagehead">
        <div>
          <span className="eyebrow">WORKSPACE INSIGHTS</span>
          <h1>Admin overview</h1>
          <p>A clear view of how your community is learning.</p>
        </div>
        <button className="button secondary" onClick={load}>
          ↻ Refresh
        </button>
      </div>

      {stats ? (
        <>
          <div className="stats-grid">
            {[
              ['People', stats.users, '↑'],
              ['Notes', stats.notes, '▤'],
              ['AI requests', stats.requests, '✧'],
              ['Success rate', stats.successRate + '%', '↗'],
            ].map((x) => (
              <div className="stat-card" key={x[0]}>
                <span>{x[0]}</span>
                <strong>{x[1]}</strong>
                <i>{x[2]}</i>
              </div>
            ))}
          </div>

          <div className="panel chartpanel">
            <div className="paneltitle">
              <div>
                <span className="eyebrow">ACTIVITY</span>
                <h2>Requests over time</h2>
              </div>
              <span className="muted">Last 30 days</span>
            </div>
            {chartData.length > 0 ? (
              <svg
                className="chart"
                viewBox="0 0 720 190"
                preserveAspectRatio="none"
                role="img"
                aria-label="Daily AI requests over the last 30 days"
              >
                <defs>
                  <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity=".22" />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="155" x2="720" y2="155" stroke="var(--line)" />
                <polygon points={`0,155 ${points} 720,155`} fill="url(#chartFill)" />
                <polyline
                  points={points}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {chartData.map((d, i) => (
                  <circle
                    key={d.date}
                    cx={chartData.length < 2 ? 360 : (i * 720) / (chartData.length - 1)}
                    cy={155 - (d.count / max) * 130}
                    r="3.5"
                    fill="var(--accent)"
                  >
                    <title>
                      {d.date}: {d.count} requests
                    </title>
                  </circle>
                ))}
              </svg>
            ) : (
              <div className="empty compact">
                <p>No activity recorded yet.</p>
              </div>
            )}
          </div>

          <div className="panel tablepanel">
            <div className="paneltitle">
              <div>
                <span className="eyebrow">COMMUNITY</span>
                <h2>Requests by learner and day</h2>
              </div>
              <div className="range">
                <input
                  aria-label="From date"
                  type="date"
                  value={range.from}
                  onChange={(e) => setRange({ ...range, from: e.target.value })}
                />
                <input
                  aria-label="To date"
                  type="date"
                  value={range.to}
                  onChange={(e) => setRange({ ...range, to: e.target.value })}
                />
                <button className="button secondary small" onClick={load}>
                  Apply
                </button>
                {(range.from || range.to) && (
                  <button
                    className="textbutton"
                    onClick={() => {
                      setRange({ from: '', to: '' });
                      adminApi
                        .perDay({})
                        .then((r) => setRows(r.items || []))
                        .catch((e) => toast(e.message));
                    }}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Learner</th>
                    <th>Email</th>
                    <th>Requests</th>
                    <th>Summary</th>
                    <th>Practice</th>
                    <th>Failed</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length > 0 ? (
                    rows.map((x, i) => (
                      <tr key={i}>
                        <td>{x.date}</td>
                        <td>{x.name}</td>
                        <td>{x.email}</td>
                        <td>{x.count}</td>
                        <td>{x.summaries}</td>
                        <td>{x.questions}</td>
                        <td>{x.failures}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>
                        No records match this date filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel tablepanel">
            <div className="paneltitle">
              <div>
                <span className="eyebrow">ACCOUNTS</span>
                <h2>People</h2>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>AI requests</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    return (
                      <tr key={u._id}>
                        <td>
                          {u.name} {isSelf && <small className="muted">(You)</small>}
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`badge ${u.role}`}>{u.role}</span>
                        </td>
                        <td>{u.requestCount}</td>
                        <td>
                          <select
                            aria-label={'Change role for ' + u.name}
                            value={u.role}
                            disabled={isSelf}
                            title={isSelf ? 'You cannot change your own role' : ''}
                            onChange={async (e) => {
                              try {
                                await http('/admin/users/' + u._id + '/role', {
                                  method: 'PATCH',
                                  body: { role: e.target.value },
                                });
                                toast('Role updated');
                                await load();
                              } catch (x) {
                                toast(x.message);
                              }
                            }}
                          >
                            <option value="student">Student</option>
                            <option value="admin">Admin</option>
                          </select>{' '}
                          <button
                            className="textbutton"
                            disabled={isSelf}
                            title={isSelf ? 'You cannot delete your own account' : ''}
                            style={isSelf ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                            onClick={async () => {
                              if (isSelf) return;
                              if (confirm('Delete ' + u.name + ' and their saved data?')) {
                                try {
                                  await http('/admin/users/' + u._id, { method: 'DELETE' });
                                  toast('Account deleted');
                                  await load();
                                } catch (x) {
                                  toast(x.message);
                                }
                              }
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="center">Loading insights…</div>
      )}
    </div>
  );
}
