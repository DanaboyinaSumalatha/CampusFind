import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../auth/AuthProvider.jsx";

function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsResponse, itemsResponse] = await Promise.all([
        apiRequest("/api/dashboard"),
        apiRequest("/api/items?sort=newest&limit=5"),
      ]);
      setDashboard(statsResponse.data);
      setRecentItems(itemsResponse.data);
    } catch (requestError) {
      setError(requestError.message || "Unable to load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadDashboard(); }, [loadDashboard, refresh]);

  const stats = dashboard ? [
    { label: "Lost items", value: dashboard.lostItems, icon: "LO", trend: "Across campus", tone: "stat-blue" },
    { label: "Found items", value: dashboard.foundItems, icon: "FO", trend: "Ready to be claimed", tone: "stat-green" },
    { label: "My reports", value: dashboard.myReports, icon: "MR", trend: "Submitted by you", tone: "stat-purple" },
    { label: "Pending claims", value: dashboard.myPendingClaims, icon: "CL", trend: "Awaiting a response", tone: "stat-amber" },
  ] : [];

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span className="eyebrow">STUDENT DASHBOARD</span>
          <h1>Welcome, {user?.name || "Student"} <span aria-hidden="true">✦</span></h1>
          <p>Every report brings a lost belonging one step closer to home.</p>
        </div>
        <div className="dashboard-date"><span className="date-dot" /> CAMPUS COMMUNITY <strong>Connected</strong></div>
      </section>

      {error && <div className="api-error" role="alert">{error} <button type="button" onClick={() => setRefresh((value) => value + 1)}>Retry</button></div>}
      {loading ? <p className="api-loading" role="status">Loading your campus dashboard…</p> : !error && (
        <section className="stats-grid" aria-label="CampusFind overview">
          {stats.map((stat) => (
            <article className="stat-card" key={stat.label}>
              <div className={`stat-icon ${stat.tone}`} aria-hidden="true">{stat.icon}</div>
              <div className="stat-copy"><span>{stat.label}</span><strong>{stat.value}</strong><small>{stat.trend}</small></div>
              <span className="stat-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </section>
      )}

      <section className="quick-actions">
        <div className="section-heading">
          <div><span className="eyebrow">TAKE ACTION</span><h2>How can we help?</h2></div>
        </div>
        <div className="action-grid">
          <Link className="action-card lost-action" to="/report/lost">
            <span className="action-icon" aria-hidden="true">↗</span>
            <span><strong>I lost something</strong><small>Tell us what went missing</small></span>
            <span className="action-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="action-card found-action" to="/report/found">
            <span className="action-icon" aria-hidden="true">✓</span>
            <span><strong>I found something</strong><small>Help reunite it with its owner</small></span>
            <span className="action-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="recent-section">
        <div className="section-heading recent-heading">
          <div><span className="eyebrow">FRESH ON CAMPUS</span><h2>Recently reported</h2></div>
          <Link className="view-all-link" to="/items">Browse items <span aria-hidden="true">→</span></Link>
        </div>
        <div className="recent-table">
          <div className="recent-table-head"><span>ITEM</span><span>LOCATION</span><span>DATE</span><span>STATUS</span></div>
          {loading && <p className="api-loading" role="status">Loading recent reports…</p>}
          {!loading && !error && recentItems.map((item) => (
            <article className="recent-row" key={item.id}>
              <div className="item-cell"><span className="item-thumb blue" aria-hidden="true">{item.name?.slice(0, 2).toUpperCase()}</span><span><strong>{item.name}</strong><small>{item.category}</small></span></div>
              <span className="row-location">{item.location}</span>
              <span className="row-date">{formatDate(item.date)}</span>
              <span><span className={`status-pill ${item.status.toLowerCase()}`}>{item.status}</span></span>
            </article>
          ))}
          {!loading && !error && recentItems.length === 0 && <p className="api-empty">No reports have been submitted yet.</p>}
        </div>
      </section>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default DashboardPage;
