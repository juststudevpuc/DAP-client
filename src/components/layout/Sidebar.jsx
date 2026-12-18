import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useAuthStore from "../../store/useAuthStore";
import { apiService } from "../../services/api";
import Swal from "sweetalert2";

// Reusable SVG icon wrapper
const Icon = ({ className = "", children }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const ICONS = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" />
      <rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" />
      <rect x="3" y="16" width="7" height="5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </>
  ),
  // Sparkles icon -> AI Analyze
  ai: (
    <>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </>
  ),
  flowchart: (
    <>
      <rect x="9" y="2" width="6" height="5" rx="1" />
      <path d="M12 7v3m0 0H6v3m6-3h6v3" />
      <rect x="3" y="13" width="6" height="6" rx="1" />
      <rect x="15" y="13" width="6" height="6" rx="1" />
    </>
  ),
  // File-text icon -> Doc Requirements
  doc: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </>
  ),
  team: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  chart: (
    <>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </>
  ),
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),
};

// Warning popup for features that are not ready
const showComingSoon = () => {
  Swal.fire({
    title: "តិចទៀតបានដល់ Production",
    text: "Feature coming soon! គ្នាលេងហុី",
    icon: "warning",
    confirmButtonText: "Close",
    confirmButtonColor: "#2563eb",
  });
};

// Single nav item (link or disabled button)
const NavItem = ({
  to,
  label,
  icon,
  active,
  disabled = false,
  theme = "blue",
  className = "",
}) => {
  const isPurple = theme === "purple";

  const base = `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all relative group text-left ${className}`;

  const activeCls = isPurple
    ? "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-purple-700 dark:text-purple-300 font-semibold"
    : "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 font-semibold";

  const idleCls = isPurple
    ? "border border-transparent text-gray-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-200 dark:hover:border-slate-700 hover:text-purple-700 dark:hover:text-purple-300"
    : "border border-transparent text-gray-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-200 dark:hover:border-slate-700 hover:text-gray-900 dark:hover:text-slate-100";

  const barCls = isPurple ? "bg-purple-600 dark:bg-purple-400" : "bg-blue-600 dark:bg-blue-400";
  const iconActive = isPurple ? "text-purple-600 dark:text-purple-300" : "text-blue-600 dark:text-blue-400";
  const iconIdle = isPurple
    ? "text-gray-400 dark:text-slate-500 group-hover:text-purple-600 dark:group-hover:text-purple-300"
    : "text-gray-400 dark:text-slate-500 group-hover:text-gray-600 dark:group-hover:text-slate-300";

  const content = (
    <>
      {active && (
        <span
          className={`absolute left-0 top-1.5 bottom-1.5 w-1 ${barCls} rounded-r-full`}
        />
      )}
      <Icon className={`w-4 h-4 ${active ? iconActive : iconIdle}`}>
        {ICONS[icon]}
      </Icon>
      <span className="flex-1">{label}</span>
      {disabled && (
        <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          Soon
        </span>
      )}
    </>
  );

  if (disabled) {
    return (
      <button
        type="button"
        onClick={showComingSoon}
        className={`${base} ${idleCls} cursor-pointer`}
      >
        {content}
      </button>
    );
  }

  return (
    <Link to={to} className={`${base} ${active ? activeCls : idleCls}`}>
      {content}
    </Link>
  );
};

export const Sidebar = ({ isOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  // Role permissions
    const isAdmin = user?.role === "admin" || user?.role === "super_admin" || user?.role === "security_admin";
  const isSuperAdmin = user?.role === "super_admin";

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You will be logged out of your DAP session.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, log out",
    });

    if (!result.isConfirmed) return;

    try {
      await apiService.logout();
    } catch (error) {
      console.error("Logout failed on server", error);
    } finally {
      logout();
      navigate("/login");
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <aside
      className={`${
        isOpen ? "w-64" : "w-0 -translate-x-full"
      } bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 ease-in-out z-20 print:hidden overflow-hidden shadow-sm`}
    >
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-blue-200 dark:shadow-none">
            C
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-900 dark:text-slate-100 tracking-tight">
              SOLVE
            </h1>
            <p className="text-[10px] font-medium text-gray-400 dark:text-slate-500 uppercase tracking-wider">
              Workspace
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
          Menu
        </div>

        {/* Disabled: shows warning popup */}
        <NavItem
          to="/dashboard"
          label="Dashboard Overview"
          icon="dashboard"
          active={isActive("/dashboard")}
        />

        {/* Working link */}
        <NavItem
          to="/weekly-plan"
          label="Weekly Action Plan"
          icon="calendar"
          active={isActive("/weekly-plan")}
        />

        <NavItem
          to="/ai-analyze"
          label="AI Analyze"
          icon="ai"
          active={isActive("/ai-analyze")}
        />

        {/* Disabled: shows warning popup */}
        <NavItem
          to="/security/dashboard"
          label="Security Dashboard"
          icon="shield"
          active={isActive("/security/dashboard")}
        />

        <NavItem
          to="/doc-requirements"
          label="Doc Requirements"
          icon="doc"
          active={isActive("/doc-requirements")}
        />

        <NavItem
          to="/flowchart-analyze"
          label="Flowchart Analyze"
          icon="flowchart"
          active={isActive("/flowchart-analyze")}
        />

        {/* Admin & Super Admin Section */}
        {isAdmin && (
          <div className="pt-4 mt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="px-3 pb-2 text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Admin Controls
            </div>

            <NavItem
              to="/admin/team-overview"
              label="Team Overview"
              icon="team"
              active={isActive("/admin/team-overview")}
            />

            <NavItem
              to="/admin/company-summary"
              label="Company Summary"
              icon="chart"
              active={isActive("/admin/company-summary")}
              className="mt-1.5"
            />
          </div>
        )}

        {/* Super Admin Exclusive Section */}
        {isSuperAdmin && (
          <div className="pt-4 mt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="px-3 pb-2 text-[10px] font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Super Admin
            </div>

            <NavItem
              to="/super-admin/manage-users"
              label="Manage Roles & Staff"
              icon="shield"
              theme="purple"
              active={isActive("/super-admin/manage-users")}
            />

            <NavItem
              to="/admin/settings"
              label="System Settings"
              icon="settings"
              theme="purple"
              active={isActive("/admin/settings")}
              className="mt-1"
            />
            <NavItem
              to="/super-admin/dashboard"
              label="Super Admin Dashboard"
              icon="dashboard"
              theme="purple"
              active={isActive("/super-admin/dashboard")}
              className="mt-1"
            />
          </div>
        )}
      </nav>

      {/* User Profile & Role Badge */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/60">
        <div className="flex items-center gap-3 px-2 py-2 mb-2">
          <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 flex items-center justify-center text-xs font-bold shrink-0">
            {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
          </div>
          <div className="overflow-hidden flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold text-gray-800 dark:text-slate-200 truncate">
                {user?.name || "Workspace User"}
              </p>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded leading-none ${
                  user?.role === "super_admin"
                    ? "bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30"
                    : user?.role === "admin"
                      ? "bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                      : "bg-gray-100 text-gray-600 border border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                }`}
              >
                {user?.role ? user.role.replace("_", " ") : "member"}
              </span>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 truncate">
                {user?.email || "Connected"}
              </p>
            </div>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="w-full h-8 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-700 dark:hover:text-red-300 justify-start gap-2 font-medium"
        >
          <Icon className="w-3.5 h-3.5">{ICONS.logout}</Icon>
          Sign Out
        </Button>
      </div>
    </aside>
  );
};