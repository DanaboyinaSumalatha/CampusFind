import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";

const statusClass = {
  Pending: "claim-pending",
  Approved: "claim-approved",
  Rejected: "claim-rejected",
};

function ClaimsPage() {
  const [filter, setFilter] = useState("All");
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest("/api/claims/me")
      .then((response) => { if (active) setClaims(response.data); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load your claims."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const visibleClaims = claims.filter((claim) => filter === "All" || claim.status === filter);

  return (
    <section className="claims-page">
      <header className="browse-heading">
        <div>
          <span className="eyebrow">STUDENT ACTIVITY</span>
          <h1>My claims</h1>
          <p>Keep track of items you have asked to claim.</p>
        </div>
      </header>

      <div className="claim-summary">
        {["Pending", "Approved", "Rejected"].map((status) => (
          <div key={status}><span>{status}</span><strong>{claims.filter((claim) => claim.status === status).length}</strong></div>
        ))}
      </div>

      <div className="claims-list-header">
        <h2>Submitted claims</h2>
        <label className="filter-control">
          <span className="sr-only">Filter claims by status</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option>
          </select>
        </label>
      </div>

      {loading ? <p className="api-loading" role="status">Loading your claims…</p>
        : error ? <div className="api-error" role="alert">{error} <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>
          : visibleClaims.length ? (
            <div className="claims-list">
              {visibleClaims.map((claim) => (
                <article className="claim-card" key={claim.id}>
                  <div className="claim-card-top">
                    <div className="claim-item-icon" aria-hidden="true">CF</div>
                    <div className="claim-card-title"><span>CLAIM FOR</span><h3>{claim.item?.name || "Item report"}</h3></div>
                    <span className={`claim-status ${statusClass[claim.status]}`}>{claim.status}</span>
                  </div>
                  <p className="claim-message">{claim.message}</p>
                  <div className="claim-card-footer">
                    <span>Submitted {formatDate(claim.createdAt)}</span>
                    <span>Reference: {String(claim.id).slice(-8).toUpperCase()}</span>
                  </div>
                  {claim.status === "Pending" && <p className="claim-response">Your claim is awaiting review.</p>}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state claims-empty">
              <span className="empty-icon" aria-hidden="true">CL</span>
              <h2>{claims.length ? `No ${filter.toLowerCase()} claims` : "No claims submitted yet"}</h2>
              <p>{claims.length ? "Choose another status to see your claims." : "Submit a claim from a found item’s details to track it here."}</p>
              <Link className="secondary-button" to="/items">Browse items</Link>
            </div>
          )}
    </section>
  );
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default ClaimsPage;
