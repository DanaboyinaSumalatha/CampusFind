import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { itemCategories } from "../constants/itemCategories.js";
import ItemImage from "../components/ItemImage.jsx";

function ItemBrowserPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [claimText, setClaimText] = useState("");
  const [claimError, setClaimError] = useState("");
  const [claimNotice, setClaimNotice] = useState("");
  const [claimSubmitting, setClaimSubmitting] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ sort, limit: "50" });
    if (query.trim()) params.set("name", query.trim());
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    return params.toString();
  }, [category, query, sort]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    apiRequest(`/api/items?${queryString}`, { signal: controller.signal })
      .then((response) => { if (active) setItems(response.data); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load reports."); })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      controller.abort();
    };
  }, [queryString, retry]);

  function closeDetails() {
    setSelectedItem(null);
    setDetailError("");
    setClaimText("");
    setClaimError("");
    setClaimNotice("");
  }

  async function viewDetails(item) {
    setSelectedItem(item);
    setDetailLoading(true);
    setDetailError("");
    setClaimNotice("");
    try {
      const response = await apiRequest(`/api/items/${item.id}`);
      setSelectedItem(response.data);
    } catch (requestError) {
      setDetailError(requestError.message || "Unable to load item details.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function submitClaim(event) {
    event.preventDefault();
    if (claimText.trim().length < 10) {
      setClaimError("Please add at least 10 characters to help verify your claim.");
      return;
    }
    setClaimSubmitting(true);
    setClaimError("");
    setClaimNotice("");
    try {
      await apiRequest("/api/claims", {
        method: "POST",
        body: { itemId: selectedItem.id, message: claimText.trim() },
      });
      setClaimNotice("Your claim was submitted and is pending review.");
    } catch (requestError) {
      setClaimError(requestError.message || "Unable to submit your claim.");
    } finally {
      setClaimSubmitting(false);
    }
  }

  const isOwnItem = selectedItem && String(selectedItem.owner?.id ?? selectedItem.owner) === user.id;

  return (
    <section className="browse-page">
      <header className="browse-heading">
        <div>
          <span className="eyebrow">CAMPUS COMMUNITY</span>
          <h1>Browse items</h1>
          <p>Explore recent reports and see if something belongs to you.</p>
        </div>
      </header>

      <div className="browse-controls">
        <label className="search-control">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by item name" aria-label="Search by item name" />
        </label>
        <label className="filter-control">
          <span className="sr-only">Filter by category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {itemCategories.map((itemCategory) => <option key={itemCategory} value={itemCategory}>{itemCategory}</option>)}
          </select>
        </label>
        <label className="filter-control">
          <span className="sr-only">Filter by status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="Lost">Lost</option>
            <option value="Found">Found</option>
            <option value="Returned">Returned</option>
          </select>
        </label>
        <label className="filter-control sort-control">
          <span className="sr-only">Sort items</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>
        </label>
      </div>

      <div className="browse-results">
        <p><strong>{loading ? "…" : items.length}</strong> {items.length === 1 ? "item" : "items"} <span>matching your filters</span></p>
        {(query || category || status) && <button className="clear-filters" type="button" onClick={() => { setQuery(""); setCategory(""); setStatus(""); }}>Clear filters</button>}
      </div>

      {loading ? <p className="api-loading" role="status">Loading campus reports…</p>
        : error ? <div className="api-error" role="alert">{error} <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>
          : items.length ? (
            <div className="item-grid">
              {items.map((item) => (
                <article className="browse-card" key={item.id}>
                  <div className="browse-image-wrap">
                    <ItemImage item={item} className="browse-image" />
                    <span className={`status-pill image-status ${item.status.toLowerCase()}`}>{item.status}</span>
                  </div>
                  <div className="browse-card-content">
                    <div className="browse-card-meta"><span>{item.category}</span><time dateTime={item.date}>{formatDate(item.date)}</time></div>
                    <h2>{item.name}</h2>
                    <p>{item.description}</p>
                    <div className="browse-location"><span aria-hidden="true">⌖</span>{item.location}</div>
                    <button className="details-button" type="button" onClick={() => void viewDetails(item)}>View details <span aria-hidden="true">→</span></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">⌕</span>
              <h2>No matching items</h2>
              <p>{query || category || status ? "Try a different search or clear some filters." : "No reports have been submitted yet."}</p>
              {(query || category || status) && <button className="secondary-button" type="button" onClick={() => { setQuery(""); setCategory(""); setStatus(""); }}>Clear filters</button>}
            </div>
          )}

      {selectedItem && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetails(); }}>
          <section className="item-dialog" role="dialog" aria-modal="true" aria-labelledby="item-dialog-title">
            <button className="dialog-close" type="button" onClick={closeDetails} aria-label="Close details">×</button>
            {detailLoading ? <p className="api-loading" role="status">Loading item details…</p> : (
              <>
                <span className={`status-pill ${selectedItem.status.toLowerCase()}`}>{selectedItem.status}</span>
                <span className="eyebrow dialog-category">{selectedItem.category}</span>
                <h2 id="item-dialog-title">{selectedItem.name}</h2>
                {detailError && <p className="form-error" role="alert">{detailError}</p>}
                <p className="dialog-description">{selectedItem.description}</p>
                <div className="dialog-info">
                  <span><small>LOCATION</small><strong>{selectedItem.location}</strong></span>
                  <span><small>REPORTED</small><strong>{formatDate(selectedItem.date)}</strong></span>
                </div>
                {selectedItem.status === "Found" && !isOwnItem ? (
                  <form className="claim-form" onSubmit={submitClaim} noValidate>
                    <label htmlFor="claim-message">Think this is yours? Tell us how you can identify it.</label>
                    <textarea id="claim-message" rows="3" value={claimText} onChange={(event) => { setClaimText(event.target.value); setClaimError(""); setClaimNotice(""); }} placeholder="Share identifying details that only the owner would know." aria-invalid={Boolean(claimError)} disabled={Boolean(claimNotice)} />
                    {claimError && <span className="field-error" role="alert">{claimError}</span>}
                    {claimNotice && <p className="form-notice" role="status">{claimNotice}</p>}
                    <button className="primary-button" type="submit" disabled={claimSubmitting || Boolean(claimNotice)}>
                      {claimSubmitting ? "Submitting…" : "Submit claim"} <span aria-hidden="true">→</span>
                    </button>
                  </form>
                ) : selectedItem.status !== "Found" ? (
                  <p className="dialog-hint">Claims can be submitted only for found items.</p>
                ) : (
                  <p className="dialog-hint">You cannot submit a claim on your own item report.</p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default ItemBrowserPage;
