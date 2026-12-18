import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RingLoader } from "react-spinners";

// Icons
const IconLogs = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const IconClock = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const IconAlertTriangle = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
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

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(typeof value === "number" && value < 1e12 ? value * 1000 : value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

export function SystemActivityLogs({ logsData, loading, error, search, setSearch, page, setPage, onRefresh }) {
  const auditLogs = logsData?.data || (Array.isArray(logsData) ? logsData : []);
  const lastPage = logsData?.last_page || 1;
  const totalCount = logsData?.total ?? auditLogs.length;

  const todayCount = logsData?.today_count ?? auditLogs.filter((log) => {
    const d = new Date(log.created_at || log.timestamp);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  const failedCount = logsData?.failed_count ?? auditLogs.filter((log) => {
    const status = (log.status || log.level || "").toLowerCase();
    const action = (log.action || log.event || "").toLowerCase();
    return status === "failed" || status === "error" || action.includes("fail") || action.includes("error");
  }).length;

  const securityCount = logsData?.security_count ?? auditLogs.filter((log) => {
    const type = (log.type || log.category || "").toLowerCase();
    const action = (log.action || log.event || "").toLowerCase();
    return type === "security" || action.includes("login") || action.includes("auth") || action.includes("security") || action.includes("password") || action.includes("token");
  }).length;

  return (
    <div className="space-y-6">
      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Activities */}
        <Card className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-24 h-24 bg-blue-50 dark:bg-blue-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-blue-100 dark:group-hover:bg-blue-500/20 transition-colors" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Total Activities</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{totalCount.toLocaleString()}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Recorded system logs</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0 shadow-inner">
            <IconLogs className="w-6 h-6" />
          </div>
        </Card>

        {/* Card 2: Today's Activities */}
        <Card className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-100 dark:group-hover:bg-indigo-500/20 transition-colors" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Today's Activities</p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{todayCount.toLocaleString()}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Recorded today</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0 shadow-inner">
            <IconClock className="w-6 h-6" />
          </div>
        </Card>

        {/* Card 3: Failed Activities */}
        <Card className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-24 h-24 bg-rose-50 dark:bg-rose-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-rose-100 dark:group-hover:bg-rose-500/20 transition-colors" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Failed Activities</p>
            <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{failedCount.toLocaleString()}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Errors & failed actions</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0 shadow-inner">
            <IconAlertTriangle className="w-6 h-6" />
          </div>
        </Card>

        {/* Card 4: Security Events */}
        <Card className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-24 h-24 bg-purple-50 dark:bg-purple-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-100 dark:group-hover:bg-purple-500/20 transition-colors" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Security Events</p>
            <h3 className="text-2xl font-black text-purple-700 dark:text-purple-300 mt-1">{securityCount.toLocaleString()}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Auth & security audits</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 shadow-inner">
            <IconShield className="w-6 h-6" />
          </div>
        </Card>
      </div>

      {/* Search Bar & Table Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <IconSearch className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search audit logs by action, user or details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <Button
            variant="outline"
            onClick={onRefresh}
            className="w-fit gap-2 text-xs border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            Refresh Logs
          </Button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
            <span>{error.message || "Failed to load audit logs."}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <RingLoader color="#3b82f6" size={36} />
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-3">Loading activity logs...</p>
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
              <IconLogs className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No activity logs found</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Try adjusting your search query or check back later.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor / User</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {auditLogs.map((log, idx) => (
                  <tr key={log.id || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatDate(log.created_at || log.timestamp)}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {log.user?.name || log.user_name || log.email || `User #${log.user_id || "—"}`}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                        {log.action || log.event || "Action"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs truncate" title={log.description || log.details || JSON.stringify(log.meta || {})}>
                      {log.description || log.details || JSON.stringify(log.meta || {}) || "—"}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">{log.ip_address || log.ip || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {lastPage > 1 && (
          <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800 mt-6">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="text-xs"
            >
              Previous
            </Button>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Page {page} of {lastPage}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => Math.min(p + 1, lastPage))}
              className="text-xs"
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
