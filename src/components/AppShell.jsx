import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider.jsx";

const links = [
  { to: "/dashboard", label: "Overview", icon: "OV" },
  { to: "/items", label: "Browse items", icon: "BR" },
  { to: "/report/lost", label: "Report lost", icon: "LO" },
  { to: "/report/found", label: "Report found", icon: "FO" },
  { to: "/my-reports", label: "My reports", icon: "MR" },
];

function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="portal">
      <aside className="sidebar">
        <NavLink className="brand" to="/dashboard" aria-label="CampusFind overview">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand-copy">
            <strong>CampusFind</strong>
            <small>STUDENT PORTAL</small>
          </span>
        </NavLink>

        <div className="sidebar-label">MENU</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              <span className="nav-icon" aria-hidden="true">{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
          <NavLink to="/claims" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <span className="nav-icon" aria-hidden="true">CL</span>
            <span>My claims</span>
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-dot" aria-hidden="true" />
            <div>
              <strong>Need a hand?</strong>
              <p>We’re here to help you find your things.</p>
            </div>
          </div>
          {user?.role === "admin" && <NavLink to="/admin" className="admin-link">Admin workspace <span aria-hidden="true">→</span></NavLink>}
        </div>
      </aside>

      <div className="portal-main">
        <header className="topbar">
          <div className="topbar-context">
            <span className="campus-label">CAMPUS COMMUNITY</span>
            <span className="campus-name">Student services</span>
          </div>
          <div className="profile-controls">
            <span className="profile-link">
              <span className="profile-avatar" aria-hidden="true">{user?.name?.slice(0, 1).toUpperCase() || "U"}</span>
              <span className="profile-name">{user?.name || "Account"}</span>
            </span>
            <button className="logout-button" type="button" onClick={signOut}>Log out</button>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppShell;
