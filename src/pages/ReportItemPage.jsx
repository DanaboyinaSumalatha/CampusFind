import { useState } from "react";
import { apiRequest } from "../api/client.js";
import { itemCategories } from "../constants/itemCategories.js";

function ReportItemPage({ type }) {
  const isLost = type === "lost";
  const verb = isLost ? "lost" : "found";
  const [values, setValues] = useState({ name: "", category: "", description: "", date: "", location: "" });
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setNotice("");
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const nextErrors = {};
    if (values.name.trim().length < 2) nextErrors.name = "Enter an item name.";
    if (!values.category) nextErrors.category = "Choose a category.";
    if (values.description.trim().length < 10) nextErrors.description = "Add at least 10 characters of detail.";
    if (!values.date) nextErrors.date = `Choose the date the item was ${verb}.`;
    if (values.date && values.date > new Date().toISOString().slice(0, 10)) nextErrors.date = "Date cannot be in the future.";
    if (values.location.trim().length < 2) nextErrors.location = "Enter a campus location.";
    if (image && !["image/jpeg", "image/png", "image/webp"].includes(image.type)) nextErrors.image = "Choose a JPG, PNG or WEBP image.";
    if (image && image.size > 5 * 1024 * 1024) nextErrors.image = "Image must be 5 MB or smaller.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    setNotice("");
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.append(key, value));
    formData.append("status", isLost ? "Lost" : "Found");
    if (image) formData.append("image", image);
    try {
      await apiRequest("/api/items", { method: "POST", body: formData });
      setNotice(`Your ${verb} report was submitted.`);
      setValues({ name: "", category: "", description: "", date: "", location: "" });
      setImage(null);
      form.reset();
    } catch (requestError) {
      setNotice(requestError.message || `Unable to submit your ${verb} report.`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="report-page">
      <div className="report-intro">
        <span className="eyebrow">{isLost ? "MISSING SOMETHING?" : "FOUND SOMETHING?"}</span>
        <h1>Report an item</h1>
        <p>Share a few details to help your campus community {isLost ? "spot what went missing" : "reunite it with its owner"}.</p>
      </div>
      <form className="report-card" onSubmit={submit} noValidate>
        <div className="report-card-heading">
          <div><h2>Item details</h2><p>Fields marked <span>*</span> are required.</p></div>
          <span className={`report-type ${type}`}>{isLost ? "LOST ITEM" : "FOUND ITEM"}</span>
        </div>

        <div className="report-fields">
          <ReportField label="Item name" name="name" value={values.name} onChange={update} error={errors.name} placeholder="e.g. Black wireless earbuds" required />
          <div className="field">
            <label htmlFor="category">Category <span className="required-mark">*</span></label>
            <select id="category" name="category" value={values.category} onChange={update} aria-invalid={Boolean(errors.category)}>
              <option value="">Select a category</option>
              {itemCategories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            {errors.category && <span className="field-error" role="alert">{errors.category}</span>}
          </div>
          <div className="field field-wide">
            <label htmlFor="description">Description <span className="required-mark">*</span></label>
            <textarea id="description" name="description" rows="4" value={values.description} onChange={update} placeholder="Add identifying details such as color, brand, or any distinguishing marks." aria-invalid={Boolean(errors.description)} />
            <div className="field-helper-row">{errors.description ? <span className="field-error" role="alert">{errors.description}</span> : <span>At least 10 characters</span>}<span>{values.description.length}/500</span></div>
          </div>
          <ReportField label={isLost ? "Date lost" : "Date found"} name="date" type="date" value={values.date} onChange={update} error={errors.date} max={new Date().toISOString().slice(0, 10)} required />
          <ReportField label={isLost ? "Where did you lose it?" : "Where did you find it?"} name="location" value={values.location} onChange={update} error={errors.location} placeholder="e.g. Main library, first floor" required />
          <div className="field field-wide">
            <label htmlFor="item-image">Photo <span className="optional-mark">OPTIONAL</span></label>
            <label className="upload-zone" htmlFor="item-image">
              <input id="item-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { setImage(event.target.files?.[0] ?? null); setErrors((current) => ({ ...current, image: "" })); }} />
              <span className="upload-icon" aria-hidden="true">↑</span>
              <span><strong>{image?.name || "Choose a photo"}</strong><small>JPG, PNG or WEBP · Up to 5 MB</small></span>
              <span className="upload-browse">Browse</span>
            </label>
            {errors.image && <span className="field-error" role="alert">{errors.image}</span>}
          </div>
        </div>

        {notice && <p className={notice.startsWith("Your ") ? "form-notice report-notice" : "form-error report-notice"} role={notice.startsWith("Your ") ? "status" : "alert"}>{notice}</p>}
        <div className="report-actions">
          <span>Reports are submitted to your CampusFind account.</span>
          <button className="primary-button report-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting…" : "Submit report"} <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </section>
  );
}

function ReportField({ label, name, value, onChange, error, type = "text", ...props }) {
  return (
    <div className={`field${error ? " field-invalid" : ""}`}>
      <label htmlFor={name}>{label} <span className="required-mark">*</span></label>
      <input id={name} name={name} type={type} value={value} onChange={onChange} aria-invalid={Boolean(error)} {...props} />
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export default ReportItemPage;
