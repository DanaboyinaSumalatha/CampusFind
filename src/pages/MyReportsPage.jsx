import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { itemCategories } from "../constants/itemCategories.js";

function MyReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const firstPage = await apiRequest("/api/items?sort=newest&limit=50&page=1");
      const allItems = [...firstPage.data];
      for (let page = 2; page <= firstPage.pagination.pages; page += 1) {
        const response = await apiRequest(`/api/items?sort=newest&limit=50&page=${page}`);
        allItems.push(...response.data);
      }
      setReports(allItems.filter((item) => String(item.owner?.id ?? item.owner) === user.id));
    } catch (requestError) {
      setError(requestError.message || "Unable to load your reports.");
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { void loadReports(); }, [loadReports, retry]);

  function beginEdit(item) {
    setNotice("");
    setEditing({
      id: item.id,
      originalStatus: item.status,
      values: {
        name: item.name,
        category: item.category,
        description: item.description,
        date: new Date(item.date).toISOString().slice(0, 10),
        location: item.location,
        status: item.status === "Returned" ? "Found" : item.status,
      },
    });
  }

  function updateField(event) {
    const { name, value } = event.target;
    setEditing((current) => ({ ...current, values: { ...current.values, [name]: value } }));
  }

  async function saveEdit(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    const { id, originalStatus, values } = editing;
    const body = { ...values };
    if (originalStatus === "Returned") delete body.status;
    try {
      await apiRequest(`/api/items/${id}`, { method: "PATCH", body });
      setEditing(null);
      setNotice("Your report was updated.");
      await loadReports();
    } catch (requestError) {
      setNotice(requestError.message || "Unable to update your report.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteReport(item) {
    if (!window.confirm(`Delete your report for “${item.name}”? This cannot be undone.`)) return;
    setNotice("");
    try {
      await apiRequest(`/api/items/${item.id}`, { method: "DELETE" });
      setReports((current) => current.filter((entry) => entry.id !== item.id));
      setNotice("Your report was deleted.");
    } catch (requestError) {
      setNotice(requestError.message || "Unable to delete your report.");
    }
  }

  return (
    <section className="my-reports-page">
      <header className="browse-heading">
        <div><span className="eyebrow">STUDENT ACTIVITY</span><h1>My reports</h1><p>Edit or remove reports you submitted.</p></div>
      </header>
      {notice && <p className={notice.startsWith("Your report was") ? "form-notice" : "form-error"} role={notice.startsWith("Your report was") ? "status" : "alert"}>{notice}</p>}
      {loading ? <p className="api-loading" role="status">Loading your reports…</p>
        : error ? <div className="api-error" role="alert">{error} <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>
          : reports.length ? (
            <div className="my-reports-list">
              {reports.map((item) => (
                <article className="my-report-card" key={item.id}>
                  <div>
                    <span className={`status-pill ${item.status.toLowerCase()}`}>{item.status}</span>
                    <h2>{item.name}</h2>
                    <p>{item.category} · {item.location} · {formatDate(item.date)}</p>
                  </div>
                  <div className="my-report-actions">
                    <button className="secondary-button" type="button" onClick={() => beginEdit(item)}>Edit</button>
                    <button className="admin-reject" type="button" onClick={() => void deleteReport(item)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>You have not reported any items</h2>
              <p>Reports you create will be listed here so you can manage them.</p>
            </div>
          )}
      {editing && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setEditing(null); }}>
          <form className="item-dialog edit-report-form" onSubmit={saveEdit}>
            <button className="dialog-close" type="button" onClick={() => setEditing(null)} aria-label="Close edit form" disabled={saving}>×</button>
            <span className="eyebrow">EDIT YOUR REPORT</span>
            <h2>{editing.values.name}</h2>
            <div className="report-fields">
              <ReportInput label="Item name" name="name" value={editing.values.name} onChange={updateField} required />
              <label className="field">Category
                <select name="category" value={editing.values.category} onChange={updateField} required>
                  {itemCategories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label className="field field-wide">Description
                <textarea name="description" rows="3" value={editing.values.description} onChange={updateField} required minLength="10" maxLength="500" />
              </label>
              <ReportInput label="Date" name="date" type="date" value={editing.values.date} onChange={updateField} required />
              <ReportInput label="Location" name="location" value={editing.values.location} onChange={updateField} required />
              {editing.originalStatus !== "Returned" && (
                <label className="field">Status
                  <select name="status" value={editing.values.status} onChange={updateField}>
                    <option>Lost</option><option>Found</option>
                  </select>
                </label>
              )}
            </div>
            <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}<span aria-hidden="true">→</span></button>
          </form>
        </div>
      )}
    </section>
  );
}

function ReportInput({ label, name, value, onChange, type = "text", ...props }) {
  return <label className="field">{label}<input name={name} type={type} value={value} onChange={onChange} {...props} /></label>;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default MyReportsPage;
