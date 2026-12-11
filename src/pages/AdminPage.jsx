import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";

function AdminPage() {
  const [dashboard, setDashboard] = useState(null);
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [claimFilter, setClaimFilter] = useState("All");
  const [itemFilter, setItemFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [retry, setRetry] = useState(0);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError("");
    const itemQuery = itemFilter === "All" ? "" : `?status=${encodeURIComponent(itemFilter)}`;
    const claimQuery = claimFilter === "All" ? "" : `?status=${encodeURIComponent(claimFilter)}`;
    try {
      const [dashboardResponse, itemsResponse, claimsResponse] = await Promise.all([
        apiRequest("/api/admin/dashboard"),
        apiRequest(`/api/admin/items${itemQuery}`),
        apiRequest(`/api/admin/claims${claimQuery}`),
      ]);
      setDashboard(dashboardResponse.data);
      setItems(itemsResponse.data);
      setClaims(claimsResponse.data);
    } catch (requestError) {
      setError(requestError.message || "Unable to load the admin workspace.");
    } finally {
      setLoading(false);
    }
  }, [claimFilter, itemFilter]);

  useEffect(() => { void loadAdminData(); }, [loadAdminData, retry]);

  async function decideClaim(claimId, status) {
    setBusyAction(claimId);
    setMessage("");
    setError("");
    try {
      await apiRequest(`/api/admin/claims/${claimId}`, { method: "PATCH", body: { status } });
      setMessage(`Claim marked ${status.toLowerCase()}.`);
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message || `Unable to ${status.toLowerCase()} claim.`);
    } finally {
      setBusyAction("");
    }
  }

  async function removeReport(item) {
    if (!window.confirm(`Permanently delete the report for “${item.name}”? This also removes its claims.`)) return;
    setBusyAction(item.id);
    setMessage("");
    setError("");
    try {
      await apiRequest(`/api/items/${item.id}`, { method: "DELETE" });
      setMessage(`Report “${item.name}” was deleted.`);
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete this report.");
    } finally {
      setBusyAction("");
    }
  }

  return (
    <section className="admin-page">
      <header className="browse-heading">
        <div>
          <span className="eyebrow">ADMIN WORKSPACE</span>
          <h1>Campus overview</h1>
          <p>Review live item reports and submitted claims.</p>
        </div>
      </header>

      {error && <div className="api-error" role="alert">{error} <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>}
      {message && <p className="form-notice admin-notice" role="status">{message}</p>}

      {loading ? <p className="api-loading" role="status">Loading the admin workspace…</p> : dashboard && (
        <div className="admin-metrics">
          <Metric label="Lost reports" value={dashboard.lostItems} tone="stat-blue" />
          <Metric label="Found reports" value={dashboard.foundItems} tone="stat-green" />
          <Metric label="Pending claims" value={dashboard.pendingClaims} tone="stat-amber" />
          <Metric label="Total reports" value={dashboard.totalReports} tone="stat-purple" />
        </div>
      )}

      <section className="admin-section">
        <div className="admin-section-heading">
          <div><h2>Submitted claims</h2><p>Approve or reject pending claims.</p></div>
          <label className="filter-control">
            <span className="sr-only">Filter admin claims by status</span>
            <select value={claimFilter} onChange={(event) => setClaimFilter(event.target.value)}>
              <option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option>
            </select>
          </label>
        </div>
        {loading ? <p className="api-loading" role="status">Loading claims…</p> : error ? null : claims.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>CLAIMANT</th><th>ITEM</th><th>SUBMITTED</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
              <tbody>
                {claims.map((claim) => (
                  <tr key={claim.id}>
                    <td><strong>{claim.claimant?.name || "Student"}</strong><small>{claim.message}</small></td>
                    <td>{claim.item?.name || "Item report"}</td>
                    <td>{formatDate(claim.createdAt)}</td>
                    <td><span className={`claim-status ${statusClass(claim.status)}`}>{claim.status}</span></td>
                    <td>
                      {claim.status === "Pending" ? (
                        <div className="admin-actions">
                          <button className="admin-approve" type="button" disabled={Boolean(busyAction)} onClick={() => void decideClaim(claim.id, "Approved")}>Approve</button>
                          <button className="admin-reject" type="button" disabled={Boolean(busyAction)} onClick={() => void decideClaim(claim.id, "Rejected")}>Reject</button>
                        </div>
                      ) : <span className="reviewed-label">Reviewed</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !error && <EmptyAdmin message="No claims match this status." />}
      </section>

      <section className="admin-section">
        <div className="admin-section-heading">
          <div><h2>Item reports</h2><p>Manage campus lost and found reports.</p></div>
          <label className="filter-control">
            <span className="sr-only">Filter reports by status</span>
            <select value={itemFilter} onChange={(event) => setItemFilter(event.target.value)}>
              <option>All</option><option>Lost</option><option>Found</option><option>Returned</option>
            </select>
          </label>
        </div>
        {loading ? <p className="api-loading" role="status">Loading reports…</p> : error ? null : items.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>ITEM REPORT</th><th>OWNER</th><th>LOCATION</th><th>DATE</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><small>{item.category}</small></td>
                    <td>{item.owner?.name || "Student"}</td>
                    <td>{item.location}</td>
                    <td>{formatDate(item.date)}</td>
                    <td><span className={`status-pill ${item.status.toLowerCase()}`}>{item.status}</span></td>
                    <td><button className="admin-reject" type="button" disabled={Boolean(busyAction)} onClick={() => void removeReport(item)}>Remove report</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !error && <EmptyAdmin message="No reports match this status." />}
      </section>
    </section>
  );
}

function Metric({ label, value, tone }) {
  return <article className="admin-metric"><span className={`stat-icon ${tone}`} aria-hidden="true">CF</span><div><span>{label}</span><strong>{value}</strong></div></article>;
}

function EmptyAdmin({ message }) {
  return <div className="admin-empty">{message}</div>;
}

function statusClass(status) {
  return `claim-${status.toLowerCase()}`;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default AdminPage;
