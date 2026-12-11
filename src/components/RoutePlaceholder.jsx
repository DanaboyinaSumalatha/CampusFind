import { Link } from "react-router-dom";

function RoutePlaceholder({ title, label }) {
  const isAccessPage = ["Sign in", "Create account", "Password help"].includes(label);

  if (isAccessPage) {
    return (
      <main className="access-page">
        <div className="access-brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand-copy">
            <strong>CampusFind</strong>
            <small>CAMPUS LOST &amp; FOUND</small>
          </span>
        </div>
        <section className="access-card">
          <span className="eyebrow">{label}</span>
          <h1>{title}</h1>
          <p>The student portal is being set up. Your sign-in and account forms will be available here.</p>
          <Link className="text-link" to="/dashboard">Preview the portal <span aria-hidden="true">→</span></Link>
        </section>
        <p className="access-footer">A little help goes a long way. Find it. Return it. Reconnect.</p>
      </main>
    );
  }

  return (
    <section className="welcome-panel">
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      <p className="lead">
        A friendly place for students to report missing belongings and help each other find them.
      </p>
      <div className="foundation-note">
        <span className="note-icon" aria-hidden="true">i</span>
        <p>This page is part of the frontend foundation. Its interactive features will be added next.</p>
      </div>
    </section>
  );
}

export default RoutePlaceholder;
