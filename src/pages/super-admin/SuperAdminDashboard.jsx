import { useState, useEffect, useMemo } from "react";
import { apiService } from "../../services/api";
import useAuthStore from "../../store/useAuthStore";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Swal from "sweetalert2";
import { RingLoader } from "react-spinners";
import { SystemActivityLogs } from "./SystemActivityLogs";

// SVG Icons
const IconOverview = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </svg>
);

const IconUsers = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const IconBuilding = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="4" y="2" width="16" height="20" rx="2" />
    <path d="M9 22v-4h6v4" />
    <path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01" />
  </svg>
);

const IconSettings = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const IconIntegration = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);

const IconBell = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const IconLogs = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const IconHealth = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
);

const IconShield = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const IconSearch = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const IconRefresh = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

const MODULE_LIST = [
  { id: "overview", label: "Admin Overview", icon: IconOverview, description: "System stats & activity" },
  { id: "people", label: "People & Roles", icon: IconUsers, description: "Manage staff & roles" },
  { id: "organization", label: "Organization", icon: IconBuilding, description: "Manage departments" },
  { id: "settings", label: "System Settings", icon: IconSettings, description: "General & Telegram automations" },
  { id: "integrations", label: "Integrations", icon: IconIntegration, description: "Telegram & Gemini status" },
  { id: "notifications", label: "Notification Center", icon: IconBell, description: "Announcements & alerts" },
  { id: "logs", label: "Activity Logs", icon: IconLogs, description: "Audit trail & events" },
  { id: "health", label: "System Health", icon: IconHealth, description: "API, DB & server metrics" },
  { id: "security", label: "Security Center", icon: IconShield, description: "Login monitoring & sessions" },
];
const EMPTY_ARRAY = [];

const getApiErrorMessage = (error) => {
  const response = error.response?.data;
  const validationMessages = response?.errors
    ? Object.values(response.errors).flat().filter(Boolean).join(" ")
    : "";
  return response?.message || validationMessages || error.message || "The request could not be completed.";
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(typeof value === "number" && value < 1e12 ? value * 1000 : value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

export function SuperAdminDashboard() {
  const currentUser = useAuthStore((state) => state.user);
  const [activeModule, setActiveModule] = useState("overview");
  const [moduleData, setModuleData] = useState({});
  const [moduleLoading, setModuleLoading] = useState(false);
  const [moduleErrors, setModuleErrors] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [auditSearch, setAuditSearch] = useState("");
  const [auditPage, setAuditPage] = useState(1);
  const [announcement, setAnnouncement] = useState({ title: "", message: "", audience: "all" });
  const [broadcasting, setBroadcasting] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptCode, setNewDeptCode] = useState("");
  const [departmentLeadId, setDepartmentLeadId] = useState("");
  const [editingDepartmentId, setEditingDepartmentId] = useState(null);
  const [settingsForm, setSettingsForm] = useState(null);
  const [testingIntegration, setTestingIntegration] = useState("");
  const [integrationTestResult, setIntegrationTestResult] = useState(null);
  const [deliveryResult, setDeliveryResult] = useState(null);
  const [savingSecuritySettings, setSavingSecuritySettings] = useState(false);

  const users = moduleData.people || EMPTY_ARRAY;
  const departments = moduleData.organization?.departments || [];
  const organizationUsers = moduleData.organization?.users || [];
  const overview = moduleData.overview;
  const integrations = moduleData.integrations || [];
  const announcements = moduleData.notifications || [];
  const auditLogs = moduleData.logs?.data || [];
  const auditLastPage = moduleData.logs?.last_page || 1;
  const security = moduleData.security || {};
  const sessions = security.sessions || EMPTY_ARRAY;

  useEffect(() => {
    let active = true;
    let timer;
    if (activeModule === "logs" && auditSearch) {
      timer = window.setTimeout(() => loadModule(), 300);
    } else {
      loadModule();
    }

    async function loadModule() {
      setModuleLoading(true);
      setModuleErrors((previous) => ({ ...previous, [activeModule]: null }));
      try {
        let value;
        switch (activeModule) {
          case "overview":
            value = await apiService.getSuperAdminOverview();
            break;
          case "people":
            value = await apiService.getAllUsers();
            break;
          case "organization": {
            const [departmentResponse, peopleResponse] = await Promise.all([
              apiService.getDepartments(),
              apiService.getAllUsers(),
            ]);
            value = {
              departments: Array.isArray(departmentResponse) ? departmentResponse : departmentResponse?.data || [],
              users: Array.isArray(peopleResponse) ? peopleResponse : peopleResponse?.data || [],
            };
            break;
          }
          case "settings":
            value = await apiService.getSuperAdminSettings();
            value = value?.data ?? value;
            break;
          case "integrations": {
            const response = await apiService.getSuperAdminIntegrations();
            value = Array.isArray(response) ? response : response?.data || [];
            break;
          }
          case "notifications": {
            const response = await apiService.getSuperAdminAnnouncements();
            value = Array.isArray(response) ? response : response?.data || [];
            break;
          }
          case "logs":
            value = await apiService.getSuperAdminAuditLogs({ page: auditPage, search: auditSearch });
            break;
          case "health":
            value = await apiService.getSuperAdminHealth();
            break;
          case "security": {
            value = await apiService.getSuperAdminSecurityOverview();
            break;
          }
          default:
            return;
        }
        if (!active) return;
        setModuleData((previous) => ({ ...previous, [activeModule]: value }));
        if (activeModule === "settings") {
          setSettingsForm({
            workspace_name: value?.workspace_name ?? "",
            timezone: value?.timezone ?? "",
            telegram_daily_ping: Boolean(value?.telegram_daily_ping),
            telegram_weekly_summary: Boolean(value?.telegram_weekly_summary),
            enforce_2fa_super_admin: Boolean(value?.enforce_2fa_super_admin),
          });
        }
      } catch (error) {
        if (active) {
          setModuleErrors((previous) => ({
            ...previous,
            [activeModule]: {
              status: error.response?.status,
              message: getApiErrorMessage(error),
            },
          }));
        }
      } finally {
        if (active) setModuleLoading(false);
      }
    }

    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [activeModule, auditPage, auditSearch, refreshKey]);

  useEffect(() => {
    if (activeModule !== "security") return undefined;
    const timer = window.setInterval(() => setRefreshKey((key) => key + 1), 30000);
    return () => window.clearInterval(timer);
  }, [activeModule]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = searchQuery.toLowerCase();
      const matchesQuery = u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || (u.role || "user") === roleFilter;
      return matchesQuery && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await apiService.updateUserRole(userId, newRole);
      setRefreshKey((key) => key + 1);
      Swal.fire({ icon: "success", title: "Role Updated", timer: 1500, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: "error", title: "Update Failed", text: getApiErrorMessage(err) });
    }
  };

  const handleDeleteUser = async (user) => {
    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Delete user?",
      text: `This will permanently delete ${user.name || user.email}.`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;
    try {
      await apiService.deleteUser(user.id);
      setRefreshKey((key) => key + 1);
      Swal.fire({ icon: "success", title: "User Deleted", timer: 1500, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: "error", title: "Delete Failed", text: getApiErrorMessage(error) });
    }
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    setDeliveryResult(null);
    setBroadcasting(true);
    try {
      const result = await apiService.createSuperAdminAnnouncement(announcement);
      setDeliveryResult(result);
      setRefreshKey((key) => key + 1);
      setAnnouncement({ title: "", message: "", audience: "all" });
    } catch (error) {
      Swal.fire({ icon: "error", title: "Announcement Failed", text: getApiErrorMessage(error) });
    } finally {
      setBroadcasting(false);
    }
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    const payload = { name: newDeptName.trim(), code: newDeptCode.trim().toUpperCase(), lead_id: Number(departmentLeadId) };
    try {
      if (editingDepartmentId) {
        await apiService.updateDepartment(editingDepartmentId, payload);
      } else {
        await apiService.createDepartment(payload);
      }
      setEditingDepartmentId(null);
      setNewDeptName("");
      setNewDeptCode("");
      setDepartmentLeadId("");
      setRefreshKey((key) => key + 1);
      Swal.fire({ icon: "success", title: editingDepartmentId ? "Department Updated" : "Department Created", timer: 1500, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: "error", title: "Department Save Failed", text: getApiErrorMessage(error) });
    }
  };

  const handleDeleteDepartment = async (department) => {
    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Delete department?",
      text: `Delete ${department.name}?`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;
    try {
      await apiService.deleteDepartment(department.id);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      Swal.fire({ icon: "error", title: "Delete Failed", text: getApiErrorMessage(error) });
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiService.updateSuperAdminSettings(settingsForm);
      setRefreshKey((key) => key + 1);
      Swal.fire({ icon: "success", title: "Settings Saved", timer: 1500, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: "error", title: "Settings Save Failed", text: getApiErrorMessage(error) });
    }
  };

  const runIntegrationTest = async (name) => {
    setTestingIntegration(name);
    setIntegrationTestResult(null);
    try {
      const result = name === "telegram"
        ? await apiService.testTelegramIntegration()
        : await apiService.testGeminiIntegration();
      setIntegrationTestResult(result);
    } catch (error) {
      setIntegrationTestResult({ name, status: "error", message: getApiErrorMessage(error) });
    } finally {
      setTestingIntegration("");
    }
  };

  const revokeSession = async (session) => {
    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Revoke session?",
      text: `Revoke session ${session.name || session.id}?`,
      showCancelButton: true,
      confirmButtonText: "Revoke",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;
    try {
      await apiService.revokeSuperAdminSession(session.id);
      setRefreshKey((key) => key + 1);
      Swal.fire({ icon: "success", title: "Session Revoked", timer: 1500, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: "error", title: "Revoke Failed", text: getApiErrorMessage(error) });
    }
  };

  const updateSecurityAlerts = async (enabled) => {
    setSavingSecuritySettings(true);
    try {
      await apiService.updateSuperAdminSecuritySettings({ telegram_alerts_enabled: enabled });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      Swal.fire({ icon: "error", title: "Security Setting Failed", text: getApiErrorMessage(error) });
    } finally {
      setSavingSecuritySettings(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 p-4 md:p-8">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-700 rounded-3xl p-6 md:p-8 text-white shadow-xl mb-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold uppercase tracking-wider text-purple-100">
                Super Admin Portal
              </span>
              <span className="text-xs text-blue-100 font-medium">Live workspace data</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">
              SOLVE Workspace Super Admin
            </h1>
            <p className="text-blue-100 text-xs md:text-sm mt-1 max-w-2xl">
              Central management console for staff roles, organizations, integrations, system health, and security controls.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => setRefreshKey((key) => key + 1)}
              variant="outline"
              className="bg-white/10 border-white/20 hover:bg-white/20 text-white gap-2 text-xs backdrop-blur-md"
            >
              <IconRefresh className={`w-3.5 h-3.5 ${moduleLoading ? "animate-spin" : ""}`} />
              Refresh System
            </Button>
          </div>
        </div>
      </div>

      {/* Module Selector Navigation Bar */}
      <div className="mb-8 overflow-x-auto pb-2 scrollbar-none">
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm min-w-max">
          {MODULE_LIST.map((mod) => {
            const IconComp = mod.icon;
            const isActive = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                onClick={() => setActiveModule(mod.id)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                <IconComp className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400 dark:text-slate-500"}`} />
                <span>{mod.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {moduleLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <RingLoader color="#3b82f6" size={48} />
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-4">Loading {MODULE_LIST.find((module) => module.id === activeModule)?.label}...</p>
        </div>
      ) : moduleErrors[activeModule] ? (
        <Card className="p-8 border-red-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 rounded-2xl text-center">
          <h2 className="text-base font-bold text-red-700 dark:text-rose-300">
            {moduleErrors[activeModule].status === 401
              ? "Authentication required"
              : moduleErrors[activeModule].status === 403
              ? "Super admin access required"
              : "Unable to load this module"}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            {moduleErrors[activeModule].status === 401
              ? "Your session is unauthenticated or expired. Please sign in again."
              : moduleErrors[activeModule].status === 403
              ? "Your account is not authorized to access this super admin area."
              : moduleErrors[activeModule].message}
          </p>
          <Button onClick={() => setRefreshKey((key) => key + 1)} className="mt-4 bg-blue-600 text-white">Retry</Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* 1. ADMIN OVERVIEW MODULE */}
          {activeModule === "overview" && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Total Users</p>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{overview?.stats?.total_users ?? "—"}</h3>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">Workspace accounts</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center">
                    <IconUsers className="w-6 h-6" />
                  </div>
                </Card>

                <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Admins</p>
                    <h3 className="text-2xl font-black text-purple-700 dark:text-purple-300 mt-1">{overview?.stats?.admins ?? "—"}</h3>
                    <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-300 mt-1">Administrator accounts</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                    <IconShield className="w-6 h-6" />
                  </div>
                </Card>

                <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Linked Telegrams</p>
                    <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{overview?.stats?.telegram_linked ?? "—"}</h3>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">Linked accounts</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                    <IconIntegration className="w-6 h-6" />
                  </div>
                </Card>

                <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Telegram Linked</p>
                    <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{overview?.stats?.telegram_percent ?? "—"}%</h3>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">Of all users</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                    <IconHealth className="w-6 h-6" />
                  </div>
                </Card>
              </div>

              {/* Two Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Users List */}
                <Card className="lg:col-span-2 p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Recent User Registrations</h3>
                      <p className="text-xs text-slate-400 dark:text-slate-500">Latest workspace registrations</p>
                    </div>
                    <Button onClick={() => setActiveModule("people")} size="sm" variant="outline" className="text-xs dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60">
                      View All Staff
                    </Button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(overview?.recent_users || []).map((u) => (
                      <div key={u.id} className="py-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center text-xs">
                            {u.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{u.name}</p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500">{u.email}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          u.role === "super_admin"
                            ? "bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300"
                            : u.role === "admin"
                            ? "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}>
                          {u.role ? u.role.replace("_", " ") : "user"}
                        </span>
                      </div>
                    ))}
                    {!overview?.recent_users?.length && <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">No recent users.</p>}
                  </div>
                </Card>

                {/* System Alerts & Notifications */}
                <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">System Alerts</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Current system notices</p>

                  <div className="space-y-3">
                    {(overview?.alerts || []).map((alert, index) => (
                      <div key={`${alert.title}-${index}`} className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 rounded-xl flex items-start gap-3 text-xs">
                        <IconHealth className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold text-amber-900 dark:text-amber-200">{alert.title}</p>
                          <p className="text-amber-700 dark:text-amber-300 text-[11px]">{alert.message}</p>
                        </div>
                      </div>
                    ))}
                    {!overview?.alerts?.length && <p className="text-xs text-slate-400 dark:text-slate-500">No system alerts.</p>}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* 2. PEOPLE & ROLES MODULE */}
          {activeModule === "people" && (
            <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Staff & Role Permissions</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Manage team accounts, assign roles, and handle access control</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl bg-white dark:bg-slate-900 dark:[&>option]:bg-slate-900"
                    aria-label="Filter by role"
                  >
                    <option value="all">All roles</option>
                    <option value="user">Users</option>
                    <option value="admin">Admins</option>
                    <option value="super_admin">Super admins</option>
                  </select>
                  <div className="relative">
                    <IconSearch className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search member..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-48 sm:w-64"
                    />
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 font-bold uppercase border-b border-slate-100 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">Member</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">Telegram</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="p-3.5 font-bold text-slate-800 dark:text-slate-200">{u.name}</td>
                        <td className="p-3.5 text-slate-500 dark:text-slate-400">{u.email}</td>
                        <td className="p-3.5">
                          {u.telegram_chat_id ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-semibold border border-emerald-200 dark:border-emerald-500/30">
                              ID: {u.telegram_chat_id}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 text-[11px]">Unlinked</span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <select
                            value={u.role || "user"}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            disabled={u.id === currentUser?.id}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 dark:[&>option]:bg-slate-900 rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                            <option value="super_admin">Super Admin</option>
                          </select>
                        </td>
                        <td className="p-3.5 text-right">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteUser(u)}
                            disabled={u.id === currentUser?.id}
                            className="text-xs"
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {!filteredUsers.length && (
                      <tr><td colSpan="5" className="p-8 text-center text-slate-400 dark:text-slate-500">No users match this search.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* 3. ORGANIZATION MODULE */}
          {activeModule === "organization" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{editingDepartmentId ? "Edit Department" : "Add New Department"}</h3>
                <form onSubmit={handleSaveDepartment} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">Department Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Quality Assurance"
                      value={newDeptName}
                      onChange={(e) => setNewDeptName(e.target.value)}
                      required
                      className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">Dept Code</label>
                    <input
                      type="text"
                      placeholder="e.g. QA"
                      value={newDeptCode}
                      onChange={(e) => setNewDeptCode(e.target.value)}
                      required
                      className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">Department Lead</label>
                    <select
                      value={departmentLeadId}
                      onChange={(e) => setDepartmentLeadId(e.target.value)}
                      required
                      className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 dark:[&>option]:bg-slate-900 rounded-xl"
                    >
                      <option value="">Select a user</option>
                      {organizationUsers.map((user) => (
                        <option key={user.id} value={user.id}>{user.name} ({user.email})</option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs">
                    {editingDepartmentId ? "Save Department" : "Create Department"}
                  </Button>
                  {editingDepartmentId && (
                    <Button type="button" variant="outline" className="w-full text-xs dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60" onClick={() => {
                      setEditingDepartmentId(null);
                      setNewDeptName("");
                      setNewDeptCode("");
                      setDepartmentLeadId("");
                    }}>Cancel Edit</Button>
                  )}
                </form>
              </Card>

              <Card className="lg:col-span-2 p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">Workspace Departments & Branches</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {departments.map((dept) => (
                    <div key={dept.id} className="p-4 border border-slate-200/80 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                          {dept.code}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{dept.members_count ?? 0} members</span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{dept.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Lead: {dept.lead?.name || "Not assigned"}</p>
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" variant="outline" className="text-xs dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60" onClick={() => {
                          setEditingDepartmentId(dept.id);
                          setNewDeptName(dept.name);
                          setNewDeptCode(dept.code);
                          setDepartmentLeadId(String(dept.lead_id ?? ""));
                        }}>Edit</Button>
                        <Button size="sm" variant="destructive" className="text-xs" onClick={() => handleDeleteDepartment(dept)}>Delete</Button>
                      </div>
                    </div>
                  ))}
                  {!departments.length && <p className="col-span-full py-8 text-center text-xs text-slate-400 dark:text-slate-500">No departments yet.</p>}
                </div>
              </Card>
            </div>
          )}

          {/* 4. SYSTEM SETTINGS MODULE */}
          {activeModule === "settings" && (
            <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Workspace System Settings</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">Configure core workspace properties and Telegram daily reminder schedules</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">General Settings</h4>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Workspace Name</label>
                    <input
                      type="text"
                      value={settingsForm?.workspace_name || ""}
                      onChange={(e) => setSettingsForm({ ...settingsForm, workspace_name: e.target.value })}
                      required
                      className="w-full p-2 text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Default Timezone</label>
                    <input
                      type="text"
                      value={settingsForm?.timezone || ""}
                      onChange={(e) => setSettingsForm({ ...settingsForm, timezone: e.target.value })}
                      required
                      className="w-full p-2 text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="p-4 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold uppercase text-purple-600 dark:text-purple-300 tracking-wider">Telegram Automation Schedule</h4>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Daily Evening Pings</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">Trigger daily report reminders automatically</p>
                    </div>
                    <input type="checkbox" checked={Boolean(settingsForm?.telegram_daily_ping)} onChange={(e) => setSettingsForm({ ...settingsForm, telegram_daily_ping: e.target.checked })} className="h-4 w-4 text-blue-600 rounded" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Weekly Summary Broadcasts</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">Send Friday company recap reports</p>
                    </div>
                    <input type="checkbox" checked={Boolean(settingsForm?.telegram_weekly_summary)} onChange={(e) => setSettingsForm({ ...settingsForm, telegram_weekly_summary: e.target.checked })} className="h-4 w-4 text-blue-600 rounded" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <input type="checkbox" checked={Boolean(settingsForm?.enforce_2fa_super_admin)} onChange={(e) => setSettingsForm({ ...settingsForm, enforce_2fa_super_admin: e.target.checked })} className="h-4 w-4 text-blue-600 rounded" />
                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Enforce 2FA for Super Admin accounts</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Persisted setting only; this does not change the login flow.</p>
                </div>
              </div>
              <Button type="submit" disabled={!settingsForm} className="bg-blue-600 hover:bg-blue-700 text-white text-xs">Save Settings</Button>
              </form>
            </Card>
          )}

          {/* 5. INTEGRATIONS MODULE */}
          {activeModule === "integrations" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {integrations.map((integration) => (
                  <Card key={integration.name} className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center font-bold">
                      {integration.name === "telegram" ? "TG" : integration.name.toUpperCase().slice(0, 2)}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{integration.name}</h3>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${integration.configured ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}`}>
                      {integration.status || (integration.configured ? "configured" : "not configured")}
                    </span>
                    {(integration.name === "telegram" || integration.name === "gemini") && (
                      <Button size="sm" variant="outline" disabled={testingIntegration === integration.name} onClick={() => runIntegrationTest(integration.name)} className="block text-xs dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60">
                        {testingIntegration === integration.name ? "Testing..." : "Test connection"}
                      </Button>
                    )}
                  </Card>
                ))}
                {!integrations.length && <p className="col-span-full py-8 text-center text-xs text-slate-400 dark:text-slate-500">No integrations are configured.</p>}
              </div>
              {integrationTestResult && (
                <Card className="p-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{integrationTestResult.name} test: {integrationTestResult.status}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{integrationTestResult.message}</p>
                  {integrationTestResult.checked_at && <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Checked {formatDate(integrationTestResult.checked_at)}</p>}
                </Card>
              )}
            </div>
          )}

          {/* 6. NOTIFICATION CENTER MODULE */}
          {activeModule === "notifications" && (
            <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Broadcast Announcement</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500">Send workspace announcements directly to team members</p>

              <form onSubmit={handleSendAnnouncement} className="space-y-4 max-w-xl">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Announcement Title</label>
                  <input
                    type="text"
                    placeholder="e.g. System Maintenance Notice"
                    value={announcement.title}
                    onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })}
                    required
                    className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Message Content</label>
                  <textarea
                    rows={4}
                    placeholder="Enter full notification details..."
                    value={announcement.message}
                    onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })}
                    required
                    className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Audience</label>
                  <select
                    value={announcement.audience}
                    onChange={(e) => setAnnouncement({ ...announcement, audience: e.target.value })}
                    className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl bg-white dark:bg-slate-900 dark:[&>option]:bg-slate-900"
                  >
                    <option value="all">All users</option>
                    <option value="admins">Admins</option>
                    <option value="users">Users</option>
                  </select>
                </div>

                <Button type="submit" disabled={broadcasting} className="bg-blue-600 hover:bg-blue-700 text-white text-xs">
                  {broadcasting ? "Broadcasting..." : "Send Broadcast Now"}
                </Button>
              </form>
              {deliveryResult && (
                <div className="max-w-xl p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300">
                  Announcement saved. Delivered: {deliveryResult.delivered_count ?? 0}; failed: {deliveryResult.failed_count ?? 0}.
                </div>
              )}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Previous Announcements</h3>
                <div className="space-y-2">
                  {announcements.map((item, index) => (
                    <div key={item.id ?? index} className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{item.message}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{item.audience} · {formatDate(item.created_at)}</p>
                    </div>
                  ))}
                  {!announcements.length && <p className="text-xs text-slate-400 dark:text-slate-500">No announcements found.</p>}
                </div>
              </div>
            </Card>
          )}

          {/* 7. ACTIVITY LOGS MODULE */}
          {activeModule === "logs" && (
            <SystemActivityLogs
              logsData={moduleData.logs}
              loading={moduleLoading}
              error={moduleErrors.logs}
              search={auditSearch}
              setSearch={setAuditSearch}
              page={auditPage}
              setPage={setAuditPage}
              onRefresh={() => setRefreshKey((k) => k + 1)}
            />
          )}

          {/* 8. SYSTEM HEALTH MODULE */}
          {activeModule === "health" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Database Latency</p>
                <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{moduleData.health?.db_latency_ms ?? "—"} ms</h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Database response time</p>
              </Card>

              <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Database Connections</p>
                <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{moduleData.health?.db_pool?.used ?? "—"} / {moduleData.health?.db_pool?.max ?? "—"}</h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">PostgreSQL backend connections / max_connections</p>
              </Card>

              <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">PHP Memory</p>
                <h3 className="text-2xl font-black text-purple-600 dark:text-purple-300 mt-1">{moduleData.health?.php_memory_mb ?? "—"} MB</h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Current PHP memory usage</p>
              </Card>

              <Card className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Storage Volume</p>
                <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{moduleData.health?.storage?.used_gb ?? "—"} / {moduleData.health?.storage?.total_gb ?? "—"} GB</h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Used / total storage</p>
              </Card>
            </div>
          )}

          {/* 9. SECURITY CENTER MODULE */}
          {activeModule === "security" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: "Failed logins · 24h", value: security.stats?.failed_logins_24h, color: "text-red-600 dark:text-red-400" },
                  { label: "New registrations · 7d", value: security.stats?.new_registrations_7d, color: "text-blue-600 dark:text-blue-400" },
                  { label: "Active sessions", value: security.stats?.active_sessions, color: "text-indigo-600 dark:text-indigo-400" },
                  { label: "Security alerts · 24h", value: security.stats?.security_alerts_24h, color: "text-amber-600 dark:text-amber-400" },
                ].map((stat) => (
                  <Card key={stat.label} className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl">
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{stat.label}</p>
                    <p className={`mt-2 text-3xl font-black ${stat.color}`}>{stat.value ?? "—"}</p>
                  </Card>
                ))}
              </div>

              <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Telegram Security Alerts</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      New registrations, unfamiliar sign-ins, and repeated failed logins are sent to linked Admin and Super Admin chats.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(security.settings?.telegram_alerts_enabled)}
                      onChange={(event) => updateSecurityAlerts(event.target.checked)}
                      disabled={savingSecuritySettings}
                      className="h-4 w-4 rounded text-blue-600"
                    />
                    {savingSecuritySettings ? "Saving..." : "Enable alerts"}
                  </label>
                </div>
                <div className={`rounded-xl border p-3 text-xs ${
                  security.settings?.telegram_configured
                    ? "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    : "border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300"
                }`}>
                  {security.settings?.telegram_configured
                    ? "Telegram bot is configured. Alerts are delivered server-side."
                    : "Telegram bot is not configured. Set TELEGRAM_BOT_TOKEN on the API server to deliver alerts."}
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">Authorized recipients</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">Only Telegram accounts linked to current Admins and Super Admins can receive security alerts.</p>
                  <div className="flex flex-wrap gap-2">
                    {(security.settings?.recipients || []).map((recipient) => (
                      <span key={recipient.id} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-700 dark:text-slate-300">
                        {recipient.name} · {recipient.chat_id_masked}
                      </span>
                    ))}
                    {!security.settings?.recipients?.length && (
                      <span className="text-xs text-slate-400 dark:text-slate-500">No linked admin Telegram chats.</span>
                    )}
                  </div>
                </div>
              </Card>

              <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Security Events</h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500">Latest server-recorded registrations, login failures, and unfamiliar sign-ins. Refreshes every 30 seconds.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setActiveModule("logs")} className="text-xs dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60">
                    Review admin activity logs
                  </Button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="p-3">Event</th>
                        <th className="p-3">Account</th>
                        <th className="p-3">Device / IP</th>
                        <th className="p-3">Time</th>
                        <th className="p-3">Severity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(security.events || []).map((event) => (
                        <tr key={event.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                          <td className="p-3">
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{event.event_type?.replace(/[._]/g, " ") || "Security event"}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{event.description}</p>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">{event.user?.email || event.email || "—"}</td>
                          <td className="p-3 text-slate-500 dark:text-slate-400">
                            <p>{[event.device_type, event.browser, event.operating_system].filter(Boolean).join(" · ") || "—"}</p>
                            <p className="text-[11px] mt-1">{event.ip_address || "IP unavailable"}</p>
                          </td>
                          <td className="p-3 text-slate-400 dark:text-slate-500 text-[11px]">{formatDate(event.created_at)}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                              event.severity === "high"
                                ? "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300"
                                : event.severity === "warning"
                                ? "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            }`}>{event.severity || "info"}</span>
                          </td>
                        </tr>
                      ))}
                      {!security.events?.length && (
                        <tr><td colSpan="5" className="p-8 text-center text-slate-400 dark:text-slate-500">No security events have been recorded.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Devices & Active Sessions</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Server-recorded session metadata. Revoking a session immediately invalidates its access token.</p>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="p-3">Account</th>
                        <th className="p-3">Device</th>
                        <th className="p-3">IP address</th>
                        <th className="p-3">Login / Activity</th>
                        <th className="p-3 text-right">Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {sessions.map((session) => (
                        <tr key={session.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                          <td className="p-3">
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{session.user_name || "Unknown user"}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">{session.user_email || "—"} · {session.user_role || "user"}</p>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">
                            <p>{[session.device_type, session.browser, session.operating_system].filter(Boolean).join(" · ") || "Device details unavailable"}</p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{session.name || "Session"}</p>
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">{session.ip_address || "Unavailable"}</td>
                          <td className="p-3 text-slate-500 dark:text-slate-400">
                            <p>Login: {formatDate(session.created_at)}</p>
                            <p className="text-[11px] mt-1">Last activity: {formatDate(session.last_activity)}</p>
                          </td>
                          <td className="p-3 text-right">
                            <Button size="sm" variant="destructive" className="text-xs" onClick={() => revokeSession(session)}>Force logout</Button>
                          </td>
                        </tr>
                      ))}
                      {!sessions.length && (
                        <tr><td colSpan="5" className="p-8 text-center text-slate-400 dark:text-slate-500">No active sessions found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SuperAdminDashboard;
