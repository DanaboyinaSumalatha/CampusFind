import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider.jsx";

const accessCopy = {
  login: {
    eyebrow: "STUDENT PORTAL",
    subtitle: "Sign in with your student email to continue.",
    action: "Sign in",
    footer: <>New to CampusFind? <Link to="/register">Create an account</Link></>,
  },
  register: {
    eyebrow: "GET STARTED",
    subtitle: "Create an account to help reconnect your campus community.",
    action: "Create account",
    footer: <>Already have an account? <Link to="/login">Sign in</Link></>,
  },
  "forgot-password": {
    eyebrow: "ACCOUNT SUPPORT",
    subtitle: "Password reset is not available yet. Contact your campus administrator for account support.",
    action: "Account support",
    footer: <>Remember your password? <Link to="/login">Back to sign in</Link></>,
  },
};

function AccessPage({ mode, title, label }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const copy = accessCopy[mode];

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setNotice("");
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    const email = values.email.trim();

    if (mode === "register" && values.name.trim().length < 2) {
      nextErrors.name = "Enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (mode !== "forgot-password" && values.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }
    if (mode === "register" && values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (mode === "forgot-password") {
      setNotice("Password reset is not available yet. Contact your campus administrator for account support.");
      return;
    }

    setIsSubmitting(true);
    setNotice("");
    try {
      const sessionUser = mode === "login"
        ? await login({ email: values.email.trim(), password: values.password })
        : await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      const requestedPath = location.state?.from?.pathname;
      const destination = sessionUser.role === "admin"
        ? "/admin"
        : requestedPath && requestedPath !== "/admin" ? requestedPath : "/dashboard";
      navigate(destination, { replace: true });
    } catch (error) {
      setNotice(error.message || "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const passwordFields = mode !== "forgot-password";

  return (
    <main className="access-page">
      <section className="access-visual" aria-label="CampusFind">
        <Link className="access-brand" to="/login">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand-copy">
            <strong>CampusFind</strong>
            <small>CAMPUS LOST &amp; FOUND</small>
          </span>
        </Link>
        <div className="visual-copy">
          <span className="visual-kicker">A COMMUNITY THAT CARES</span>
          <h1>Lost something?<br />You’re in the right place.</h1>
          <p>Small acts of kindness bring our campus closer. Let’s help every lost item find its way home.</p>
        </div>
        <div className="visual-footnote"><span aria-hidden="true">✦</span> Find it. Return it. Reconnect.</div>
      </section>

      <section className="access-content">
        <div className="access-content-inner">
          <div className="mobile-access-brand">
            <span className="brand-mark" aria-hidden="true">C</span>
            <span className="brand-copy"><strong>CampusFind</strong><small>STUDENT PORTAL</small></span>
          </div>
          <span className="eyebrow">{copy.eyebrow}</span>
          <h2 className="access-title">{title}</h2>
          <p className="access-subtitle">{copy.subtitle}</p>

          <form className="access-form" onSubmit={submit} noValidate>
            {mode === "register" && (
              <FormField
                label="Full name"
                name="name"
                value={values.name}
                onChange={update}
                error={errors.name}
                placeholder="Your name"
                autoComplete="name"
              />
            )}
            <FormField
              label="Student email"
              name="email"
              type="email"
              value={values.email}
              onChange={update}
              error={errors.email}
              placeholder="you@college.edu"
              autoComplete="email"
            />
            {passwordFields && (
              <FormField
                label="Password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={values.password}
                onChange={update}
                error={errors.password}
                placeholder="At least 8 characters"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                suffix={
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                }
              />
            )}
            {mode === "register" && (
              <FormField
                label="Confirm password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={values.confirmPassword}
                onChange={update}
                error={errors.confirmPassword}
                placeholder="Re-enter your password"
                autoComplete="new-password"
              />
            )}
            {mode === "login" && (
              <div className="form-options">
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
            )}
            {notice && <p className={mode === "forgot-password" ? "form-notice" : "form-error"} role="alert">{notice}</p>}
            <button className="primary-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Please wait…" : copy.action}<span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="access-switch">{copy.footer}</p>
          <p className="privacy-note">Your sign-in is securely handled by CampusFind.</p>
        </div>
        <span className="access-page-label">{label}</span>
      </section>
    </main>
  );
}

function FormField({ label, name, value, onChange, error, type = "text", suffix, ...props }) {
  return (
    <div className={`field${error ? " field-invalid" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <div className="field-control">
        <input id={name} name={name} type={type} value={value} onChange={onChange} aria-invalid={Boolean(error)} {...props} />
        {suffix}
      </div>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

export default AccessPage;
