import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "../components/AppShell.jsx";
import RequireAuth from "../components/RequireAuth.jsx";
import RoutePlaceholder from "../components/RoutePlaceholder.jsx";
import { useAuth } from "../auth/AuthProvider.jsx";
import AccessPage from "../pages/AccessPage.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import ClaimsPage from "../pages/ClaimsPage.jsx";
import ItemBrowserPage from "../pages/ItemBrowserPage.jsx";
import AdminPage from "../pages/AdminPage.jsx";
import MyReportsPage from "../pages/MyReportsPage.jsx";
import ReportItemPage from "../pages/ReportItemPage.jsx";

const appPages = [
  { path: "dashboard", title: "Your campus, a little more connected", label: "Dashboard" },
  { path: "items", title: "Browse campus items", label: "Browse items" },
  { path: "report/lost", title: "Report a lost item", label: "Report lost" },
  { path: "report/found", title: "Report a found item", label: "Report found" },
  { path: "claims", title: "Your claims", label: "My claims" },
  { path: "my-reports", title: "Your item reports", label: "My reports" },
  { path: "admin", title: "CampusFind admin", label: "Admin" },
];

const accessPages = [
  { path: "login", title: "Welcome back", label: "Sign in" },
  { path: "register", title: "Join your campus community", label: "Create account" },
  { path: "forgot-password", title: "Reset your password", label: "Password help" },
];

function App() {
  const { user, loading } = useAuth();
  const defaultPath = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <Routes>
      <Route path="/" element={<Navigate to={loading ? "/login" : user ? defaultPath : "/login"} replace />} />
      {accessPages.map((page) => (
        <Route
          key={page.path}
          path={`/${page.path}`}
          element={user && page.path !== "forgot-password"
            ? <Navigate to={defaultPath} replace />
            : <AccessPage mode={page.path} title={page.title} label={page.label} />}
        />
      ))}
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          {appPages.map((page) => (
            <Route
              key={page.path}
              path={`/${page.path}`}
              element={page.path === "admin" ? (
                <RequireAuth role="admin"><AdminPage /></RequireAuth>
              ) : page.path === "dashboard" ? (
                <DashboardPage />
              ) : page.path === "items" ? (
                <ItemBrowserPage />
              ) : page.path === "claims" ? (
                <ClaimsPage />
              ) : page.path === "my-reports" ? (
                <MyReportsPage />
              ) : page.path === "report/lost" || page.path === "report/found" ? (
                <ReportItemPage type={page.path === "report/lost" ? "lost" : "found"} />
              ) : (
                <RoutePlaceholder title={page.title} label={page.label} />
              )}
            />
          ))}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
