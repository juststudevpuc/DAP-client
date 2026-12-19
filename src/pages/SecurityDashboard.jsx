import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Gauge,
  KeyRound,
  Loader2,
  Minus,
  RefreshCw,
  ScrollText,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Webhook,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { useTheme } from "../context/ThemeContext";
import useAuthStore from "../store/useAuthStore";
import { cn } from "@/lib/utils";
import {
  OVERALL_HEALTH_THRESHOLDS,
  SECURITY_POLL_INTERVAL_MS,
  SECURITY_THRESHOLDS,
  SECURITY_TIMEFRAMES,
  blockIp,
  computeOverallAttackHealth,
  evaluateKpiHealth,
  fetchAdminAuditLog,
  fetchSecurityEvents,
  fetchSecurityOffenders,
  fetchSecurityOverview,
  fetchSecurityTimeseries,
  inspectIp,
  isAbortError,
  unblockIp,
} from "../services/securityApi";

const SECURITY_WRITE_ROLES = ["admin", "super_admin", "security_admin"];

function can(role, permission) {
  const normalizedRole = String(role || "").toLowerCase();
  if (permission === "security:block_ip") {
    return SECURITY_WRITE_ROLES.includes(normalizedRole);
  }
  return false;
}

const numberFormatter = new Intl.NumberFormat("en-US");

const HEALTH_META = {
  healthy: {
    label: "Healthy",
    badge:
      "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
    dot: "bg-emerald-500",
  },
  elevated: {
    label: "Elevated",
    badge:
      "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
    dot: "bg-amber-500",
  },
  critical: {
    label: "Critical",
    badge:
      "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
    dot: "bg-rose-500",
  },
};

const SEVERITY_STYLES = {
  critical:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  high:
    "bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30",
  medium:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  low:
    "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
};

const ACTION_STYLES = {
  blocked:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  "rate-limited":
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  throttled:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  challenged:
    "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
  logged:
    "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/60 dark:text-slate-200 dark:ring-slate-500/30",
};

const OFFENDER_STATUS_STYLES = {
  blocked:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  watchlist:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  "rate-limited":
    "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
  monitoring:
    "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
};

const AUDIT_CATEGORY_STYLES = {
  staff:
    "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  settings:
    "bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
  webhook:
    "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
  config:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
};

const ROLE_STYLES = {
  super_admin:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  security_admin:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  admin:
    "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30",
  system:
    "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/60 dark:text-slate-200 dark:ring-slate-500/30",
};

const KPI_LABELS = {
  systemStatus: "System Status",
  activeAlerts: "Active Alerts",
  firewallStatus: "Firewall Status",
  failedLogins1h: "Failed Logins (1h)",
  rateLimited1h: "Rate-Limited Requests (1h)",
  errorRate5xx: "5xx Error Rate",
};

const DELTA_TONE = {
  good: "text-emerald-600 dark:text-emerald-400",
  bad: "text-rose-600 dark:text-rose-400",
  neutral: "text-slate-500 dark:text-slate-400",
};

const SEVERITY_OPTIONS = [
  { value: "", label: "All severities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const EVENT_TYPE_OPTIONS = [
  { value: "", label: "All event types" },
  { value: "failed_login", label: "Failed login" },
  { value: "rate_limit_429", label: "Rate limit (429)" },
  { value: "waf_probe", label: "WAF probe" },
  { value: "forbidden_403", label: "Forbidden (403)" },
  { value: "server_5xx", label: "Server 5xx" },
  { value: "token_anomaly", label: "Token anomaly" },
  { value: "webhook_reject", label: "Webhook reject" },
  { value: "login.failed", label: "Login failed (legacy)" },
  { value: "login.repeated_failures", label: "Repeated failures" },
  { value: "login.suspicious", label: "Suspicious login" },
  { value: "registration.created", label: "Registration" },
];

const toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2600,
  timerProgressBar: true,
  width: "360px",
});

function showToast(icon, title) {
  toast.fire({ icon, title });
}

function formatNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numberFormatter.format(numeric) : "â€”";
}

function formatPct(value, digits = 2) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? `${numeric.toFixed(digits)}%` : "â€”";
}

function formatClock(iso) {
  if (!iso) return "â€”";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "â€”";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatDateTime(iso) {
  if (!iso) return "â€”";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "â€”";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatFullDateTime(iso) {
  if (!iso) return "â€”";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "â€”";
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatRelative(iso) {
  if (!iso) return "â€”";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "â€”";
  const diffSeconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatRole(role) {
  if (!role) return "unknown";
  return String(role).replace(/_/g, " ");
}

function buildDelta(value, baseline, options = {}) {
  const { unit = "", digits = 0, suffixPct = false, betterWhen = "lower" } = options;
  const numericValue = Number(value);
  const numericBaseline = Number(baseline);
  const delta = numericValue - numericBaseline;

  if (!Number.isFinite(delta)) {
    return { text: "â€”", tone: "neutral", direction: "flat" };
  }

  const rounded = Number(delta.toFixed(digits + 2));
  const direction = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  const magnitude = Math.abs(rounded);

  let text;
  if (unit === "pp") {
    text = `${sign}${magnitude.toFixed(digits)}pp`;
  } else {
    const pctSuffix =
      suffixPct && numericBaseline > 0
        ? ` (${sign}${Math.abs((rounded / numericBaseline) * 100).toFixed(0)}%)`
        : "";
    text = `${sign}${magnitude.toFixed(digits)}${pctSuffix}`;
  }

  const tone =
    direction === "flat"
      ? "neutral"
      : (direction === "up") === (betterWhen === "higher")
        ? "good"
        : "bad";

  return { text, tone, direction };
}

function buildKpiCards(overview) {
  if (!overview?.metrics) return [];
  const { metrics, baselines = {}, thresholds = SECURITY_THRESHOLDS, alertBreakdown } = overview;
  const rules = thresholds || SECURITY_THRESHOLDS;
  const system = metrics.systemStatus || {};
  const firewall = metrics.firewallStatus || {};
  const uptime = Number(system.uptimePct);
  const uptimeBaseline = Number(baselines.systemUptimePct);
  const efficacy = Number(firewall.efficacyPct);
  const efficacyBaseline = Number(baselines.firewallEfficacyPct);

  const alertBreakdownText = alertBreakdown
    ? `WAF ${formatNumber(alertBreakdown.waf ?? 0)} Â· Webhook ${formatNumber(alertBreakdown.webhook ?? 0)}`
    : "Open security alerts";

  return [
    {
      key: "systemStatus",
      label: KPI_LABELS.systemStatus,
      icon: Server,
      iconTint: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
      value: system.value || "Unknown",
      detail: Number.isFinite(uptime) ? `Uptime ${formatPct(uptime)}` : "Uptime unavailable",
      status: evaluateKpiHealth("systemStatus", metrics, rules),
      delta: buildDelta(uptime, uptimeBaseline, {
        unit: "pp",
        digits: 2,
        betterWhen: "higher",
      }),
      baselineText: Number.isFinite(uptimeBaseline) ? `${formatPct(uptimeBaseline)} uptime` : "â€”",
    },
    {
      key: "activeAlerts",
      label: KPI_LABELS.activeAlerts,
      icon: AlertTriangle,
      iconTint: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
      value: formatNumber(metrics.activeAlerts),
      detail: alertBreakdownText,
      status: evaluateKpiHealth("activeAlerts", metrics, rules),
      delta: buildDelta(metrics.activeAlerts, baselines.activeAlerts, {
        digits: 0,
        suffixPct: true,
        betterWhen: "lower",
      }),
      baselineText: formatNumber(baselines.activeAlerts),
    },
    {
      key: "firewallStatus",
      label: KPI_LABELS.firewallStatus,
      icon: Shield,
      iconTint: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
      value: firewall.value || "Unknown",
      detail: Number.isFinite(efficacy) ? `Efficacy ${formatPct(efficacy, 1)}` : "Efficacy unavailable",
      status: evaluateKpiHealth("firewallStatus", metrics, rules),
      delta: buildDelta(efficacy, efficacyBaseline, {
        unit: "pp",
        digits: 1,
        betterWhen: "higher",
      }),
      baselineText: Number.isFinite(efficacyBaseline) ? `${formatPct(efficacyBaseline, 1)} efficacy` : "â€”",
    },
    {
      key: "failedLogins1h",
      label: KPI_LABELS.failedLogins1h,
      icon: KeyRound,
      iconTint: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
      value: formatNumber(metrics.failedLogins1h),
      detail: `Healthy â‰¤ ${formatNumber(rules.failedLogins1h?.healthyMax)} Â· Critical > ${formatNumber(rules.failedLogins1h?.elevatedMax)}`,
      status: evaluateKpiHealth("failedLogins1h", metrics, rules),
      delta: buildDelta(metrics.failedLogins1h, baselines.failedLogins1h, {
        digits: 0,
        suffixPct: true,
        betterWhen: "lower",
      }),
      baselineText: formatNumber(baselines.failedLogins1h),
    },
    {
      key: "rateLimited1h",
      label: KPI_LABELS.rateLimited1h,
      icon: Gauge,
      iconTint: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400",
      value: formatNumber(metrics.rateLimited1h),
      detail: `Healthy â‰¤ ${formatNumber(rules.rateLimited1h?.healthyMax)} Â· Critical > ${formatNumber(rules.rateLimited1h?.elevatedMax)}`,
      status: evaluateKpiHealth("rateLimited1h", metrics, rules),
      delta: buildDelta(metrics.rateLimited1h, baselines.rateLimited1h, {
        digits: 0,
        suffixPct: true,
        betterWhen: "lower",
      }),
      baselineText: formatNumber(baselines.rateLimited1h),
    },
    {
      key: "errorRate5xx",
      label: KPI_LABELS.errorRate5xx,
      icon: Activity,
      iconTint: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
      value: formatPct(metrics.errorRate5xx, 1),
      detail: `Healthy â‰¤ ${formatPct(rules.errorRate5xx?.healthyMax, 1)} Â· Critical > ${formatPct(rules.errorRate5xx?.elevatedMax, 1)}`,
      status: evaluateKpiHealth("errorRate5xx", metrics, rules),
      delta: buildDelta(metrics.errorRate5xx, baselines.errorRate5xx, {
        unit: "pp",
        digits: 1,
        betterWhen: "lower",
      }),
      baselineText: formatPct(baselines.errorRate5xx, 1),
    },
  ];
}

function HealthBadge({ status }) {
  const meta = HEALTH_META[status] ?? HEALTH_META.elevated;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset",
        meta.badge
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

function StatusPill({ styleClass, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset",
        styleClass
      )}
    >
      {children}
    </span>
  );
}

function KpiCard({ card }) {
  const Icon = card.icon;
  const DeltaIcon =
    card.delta.direction === "up" ? ArrowUp : card.delta.direction === "down" ? ArrowDown : Minus;

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", card.iconTint)}>
            <Icon className="h-4 w-4" />
          </span>
          <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
        </div>
        <HealthBadge status={card.status} />
      </div>

      <div className="mt-3">
        <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{card.value}</p>
        <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400" title={card.detail}>
          {card.detail}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
        <span className={cn("inline-flex items-center gap-0.5 font-semibold", DELTA_TONE[card.delta.tone])}>
          <DeltaIcon className="h-3 w-3" />
          {card.delta.text}
        </span>
        <span className="text-slate-500 dark:text-slate-400">vs baseline {card.baselineText}</span>
      </div>
    </div>
  );
}

function KpiCardSkeleton() {
  return (
    <div className="h-full rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="mt-4 h-8 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-2 h-3 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="h-3 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

function HealthScoreRing({ score, status, isDark }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, Number(score) || 0));
  const stroke = status === "healthy" ? "#10b981" : status === "elevated" ? "#f59e0b" : "#f43f5e";
  const trackColor = isDark ? "#1e293b" : "#e2e8f0";

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke={trackColor} strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clampedScore / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold leading-none text-slate-900 dark:text-slate-100">{clampedScore}</span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">/ 100</span>
      </div>
    </div>
  );
}

function WebhookSummary({ summary }) {
  if (!summary) return null;
  const channels = Array.isArray(summary.channels) ? summary.channels : [];

  return (
    <div className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60 lg:w-auto lg:min-w-[250px]">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
        <Webhook className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
        Webhook Alert Summary
      </div>
      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
        {formatNumber(summary.total)} alerts Â·{" "}
        <span className="font-semibold text-rose-600 dark:text-rose-400">{formatNumber(summary.critical)} critical</span>{" "}
        Â· <span className="font-semibold text-amber-600 dark:text-amber-400">{formatNumber(summary.elevated)} elevated</span>
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
        {channels.length > 0 && <span className="capitalize">{channels.join(" Â· ")}</span>}
        {summary.lastReceivedAt && <span title={formatFullDateTime(summary.lastReceivedAt)}>Last received {formatRelative(summary.lastReceivedAt)}</span>}
      </p>
    </div>
  );
}

function OverallHealthSection({ health, overview, isDark }) {
  const status = health?.status ?? "elevated";
  const score = health?.score ?? 0;
  const crossed = health?.crossed ?? [];
  const { healthyMin = 85, elevatedMin = 60 } = OVERALL_HEALTH_THRESHOLDS;

  const bannerTone =
    status === "healthy"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
      : status === "elevated"
        ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200";

  const chipTone = (crossedStatus) =>
    crossedStatus === "critical"
      ? "border-rose-300/70 bg-rose-100/70 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
      : "border-amber-300/70 bg-amber-100/70 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200";

  const BannerIcon = status === "healthy" ? CheckCircle2 : status === "critical" ? ShieldAlert : AlertTriangle;
  const postureLabel = status === "healthy" ? "Healthy posture" : status === "elevated" ? "Elevated risk posture" : "Critical posture";
  const bannerTitle =
    status === "healthy"
      ? "All security signals within healthy thresholds"
      : status === "elevated"
        ? "Elevated security signals detected"
        : "Critical security threshold crossed";
  const bannerText =
    status === "healthy"
      ? `Overall attack health is ${score}/100. No monitored KPI has crossed its baseline threshold.`
      : status === "elevated"
        ? `${crossed.length} of 6 signals crossed threshold. Overall attack health is ${score}/100 â€” review the highlighted signals and recent activity below.`
        : `${crossed.length} of 6 signals are in a critical state. Overall attack health is ${score}/100 â€” immediate action is recommended.`;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <HealthScoreRing score={score} status={status} isDark={isDark} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Overall Attack Health</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{postureLabel}</h2>
              <HealthBadge status={status} />
            </div>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Weighted score across 6 live security signals. Thresholds: {healthyMin}+ Healthy, {elevatedMin}â€“{healthyMin - 1} Elevated, below {elevatedMin} Critical.
            </p>
          </div>
        </div>

        <WebhookSummary summary={overview?.webhookAlertSummary} />
      </div>

      <div role="status" className={cn("mt-5 flex items-start gap-3 rounded-lg border px-4 py-3 transition-colors", bannerTone)}>
        <BannerIcon className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{bannerTitle}</p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">{bannerText}</p>
          {crossed.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {crossed.map((item) => (
                <span
                  key={item.key}
                  className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold", chipTone(item.status))}
                >
                  {KPI_LABELS[item.key] || item.key}
                  <span className="opacity-70">Â· {HEALTH_META[item.status]?.label || item.status}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function AttackTimelineTooltip({ active, payload }) {
  const { isDark } = useTheme();

  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    color: isDark ? "#f1f5f9" : "#0f172a",
  };

  return (
    <div
      style={tooltipStyle}
      className="min-w-[220px] rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900"
    >
      <p className="font-semibold text-slate-900 dark:text-slate-100">{row?.timestamp ? formatDateTime(row.timestamp) : row?.label}</p>
      <div className="mt-2 space-y-1">
        <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            Normal Requests
          </span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">{formatNumber(row?.normal)}</span>
        </p>
        <p className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Blocked Attacks
          </span>
          <span className="font-semibold text-rose-600 dark:text-rose-400">{formatNumber(row?.blocked)}</span>
        </p>
      </div>
      <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
        <p className="flex items-center justify-between gap-4">
          <span>401 Unauthorized</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">{formatNumber(row?.unauthorized)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>403 Forbidden</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">{formatNumber(row?.forbidden)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>429 Rate-limited</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">{formatNumber(row?.rateLimited)}</span>
        </p>
      </div>
    </div>
  );
}

function EmptyTable({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
      <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          <tr>
            {Array.from({ length: cols }).map((_, index) => (
              <th key={index} className="px-4 py-3">
                <div className="h-3 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex} className="border-t border-slate-100 dark:border-slate-800">
              {Array.from({ length: cols }).map((__, colIndex) => (
                <td key={colIndex} className="px-4 py-3">
                  <div className="h-3 w-full max-w-[140px] animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  {colIndex < 2 && <div className="mt-2 h-2.5 w-20 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ThreatFeedTable({ threats, loading }) {
  if (loading) {
    return <TableSkeleton rows={6} cols={5} />;
  }

  if (!threats?.length) {
    return (
      <EmptyTable
        icon={ShieldCheck}
        title="No active threats detected"
        description="No security events match the current filters. Try widening the timeframe or clearing filters."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3">Timestamp</th>
            <th className="px-4 py-3">Source IP</th>
            <th className="px-4 py-3">Target Endpoint</th>
            <th className="px-4 py-3">Attack Type</th>
            <th className="px-4 py-3">Action Taken</th>
          </tr>
        </thead>
        <tbody>
          {threats.map((threat) => (
            <tr
              key={threat.id}
              className="border-t border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/40"
            >
              <td className="px-4 py-3 align-top">
                <p className="whitespace-nowrap text-xs font-semibold text-slate-900 dark:text-slate-100" title={formatFullDateTime(threat.timestamp)}>
                  {formatRelative(threat.timestamp)}
                </p>
                <p className="mt-0.5 whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400">{formatClock(threat.timestamp)}</p>
              </td>
              <td className="px-4 py-3 align-top">
                <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">{threat.ip || "â€”"}</p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{[threat.country, threat.method].filter(Boolean).join(" Â· ") || "â€”"}</p>
              </td>
              <td className="px-4 py-3 align-top">
                <code className="inline-block max-w-[240px] truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  {threat.endpoint || "/"}
                </code>
              </td>
              <td className="px-4 py-3 align-top">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{threat.attackType || "Security event"}</p>
                <div className="mt-1">
                  <StatusPill styleClass={SEVERITY_STYLES[String(threat.severity || "").toLowerCase()] || OFFENDER_STATUS_STYLES.monitoring}>
                    {threat.severity || "unknown"}
                  </StatusPill>
                </div>
              </td>
              <td className="px-4 py-3 align-top">
                <StatusPill styleClass={ACTION_STYLES[String(threat.action || "").toLowerCase()] || ACTION_STYLES.logged}>
                  {threat.action || "Logged"}
                </StatusPill>
                {threat.statusCode ? <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">HTTP {threat.statusCode}</p> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OffendersTable({
  offenders,
  loading,
  blockedIps,
  blockingIp,
  blockNotice,
  canManageBlocks,
  onBlock,
  onUnblock,
  onInspect,
  onDismissNotice,
}) {
  return (
    <div>
      {blockNotice && (
        <div
          role="status"
          className={cn(
            "mx-4 mt-4 flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs",
            blockNotice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          )}
        >
          <div className="flex items-start gap-2">
            {blockNotice.tone === "success" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <div>
              <p className="font-semibold">{blockNotice.message}</p>
              {blockNotice.until && <p className="mt-0.5 opacity-80">Block expires at {formatDateTime(blockNotice.until)}.</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label="Dismiss block notice"
            className="rounded-md p-1 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {!canManageBlocks && (
        <div className="mx-4 mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Read-only access: you can inspect offenders, but only admins can block or unblock IPs.</p>
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={6} cols={4} />
      ) : !offenders?.length ? (
        <EmptyTable
          icon={ShieldAlert}
          title="No offenders recorded"
          description="Source IPs that trigger repeated attack rules will be listed here."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">IP Address</th>
                <th className="px-4 py-3">Hits</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {offenders.map((offender) => {
                const ip = offender.ip;
                const localBlock = blockedIps[ip];
                const isBlocked = Boolean(localBlock?.blocked) || String(offender.status || "").toLowerCase() === "blocked";
                const isBlocking = blockingIp === ip;
                const statusKey = isBlocked ? "blocked" : String(offender.status || "").toLowerCase();

                return (
                  <tr key={ip} className="border-t border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 align-middle">
                      <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">{ip}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {[offender.country, offender.asn].filter(Boolean).join(" Â· ") || "â€”"}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{formatNumber(offender.hits)}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{formatNumber(offender.blockedCount)} blocked</p>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <StatusPill styleClass={OFFENDER_STATUS_STYLES[statusKey] || OFFENDER_STATUS_STYLES.monitoring}>
                        {isBlocked ? "blocked" : offender.status || "monitoring"}
                      </StatusPill>
                      {localBlock?.until && <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Until {formatDateTime(localBlock.until)}</p>}
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center justify-end gap-2">
                        {canManageBlocks && isBlocked && (
                          <button
                            type="button"
                            onClick={() => onUnblock(offender)}
                            disabled={isBlocking}
                            className={cn(
                              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed",
                              "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                            )}
                            title="Unblock this IP"
                          >
                            {isBlocking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Unlock className="h-3.5 w-3.5" />}
                            {isBlocking ? "Updating..." : "Unblock"}
                          </button>
                        )}
                        {canManageBlocks && !isBlocked && (
                          <button
                            type="button"
                            onClick={() => onBlock(offender)}
                            disabled={isBlocking}
                            className={cn(
                              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed",
                              "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                            )}
                            title="Block this IP"
                          >
                            {isBlocking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
                            {isBlocking ? "Blocking..." : "Block IP"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onInspect(offender.ip)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AuditLogTable({ logs, loading }) {
  if (loading) {
    return <TableSkeleton rows={6} cols={4} />;
  }

  if (!logs?.length) {
    return (
      <EmptyTable
        icon={ScrollText}
        title="No administrative changes logged"
        description="Role changes, settings updates, and webhook configuration changes will be recorded here."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3">Timestamp</th>
            <th className="px-4 py-3">Actor</th>
            <th className="px-4 py-3">Change / Action</th>
            <th className="px-4 py-3">Source IP</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => {
            const categoryKey = String(log.category || "").toLowerCase();
            const roleKey = String(log.actor?.role || "").toLowerCase();

            return (
              <tr key={log.id} className="border-t border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3 align-top">
                  <p className="whitespace-nowrap text-xs font-semibold text-slate-900 dark:text-slate-100" title={formatFullDateTime(log.timestamp)}>
                    {formatRelative(log.timestamp)}
                  </p>
                  <p className="mt-0.5 whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400">{formatDateTime(log.timestamp)}</p>
                </td>
                <td className="px-4 py-3 align-top">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{log.actor?.name || "System"}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <StatusPill styleClass={ROLE_STYLES[roleKey] || ROLE_STYLES.system}>{formatRole(log.actor?.role)}</StatusPill>
                  </div>
                  {log.actor?.email && <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{log.actor.email}</p>}
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill styleClass={AUDIT_CATEGORY_STYLES[categoryKey] || ROLE_STYLES.system}>{log.category || "config"}</StatusPill>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{log.action}</p>
                  </div>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">{log.details || "â€”"}</p>
                </td>
                <td className="px-4 py-3 align-top">
                  <p className="font-mono text-xs text-slate-700 dark:text-slate-300">{log.ip || "â€”"}</p>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function InspectModal({ inspect, blocked, blocking, canManageBlocks, onClose, onBlock, onUnblock }) {
  useEffect(() => {
    if (!inspect.open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [inspect.open, onClose]);

  if (!inspect.open) return null;

  const data = inspect.data;
  const statusKey = String(data?.status || "").toLowerCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={`Inspect offender ${inspect.ip}`}>
      <button
        type="button"
        aria-label="Close inspection dialog"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-slate-900/50 backdrop-blur-sm dark:bg-black/70"
      />
      <div className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <Eye className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Offender Inspection</h2>
              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">{inspect.ip}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection dialog"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5">
          {inspect.loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400">Loading offender intelligence...</p>
            </div>
          ) : inspect.error ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{inspect.error}</p>
            </div>
          ) : data ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill styleClass={OFFENDER_STATUS_STYLES[statusKey] || OFFENDER_STATUS_STYLES.monitoring}>{data.status || "monitoring"}</StatusPill>
                {blocked && <StatusPill styleClass={OFFENDER_STATUS_STYLES.blocked}>blocked</StatusPill>}
                {data.reputationScore !== undefined && data.reputationScore !== null && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Reputation score {formatNumber(data.reputationScore)}/100</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Location / Network</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{[data.country, data.countryCode].filter(Boolean).join(" Â· ") || "Unknown"}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{data.asn || "Unknown ASN"}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Traffic Volume</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{formatNumber(data.hits)} hits Â· {formatNumber(data.blockedCount)} blocked</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Top target {data.topEndpoint || "â€”"}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">First Seen</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{formatDateTime(data.firstSeen)}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Last Seen</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{formatDateTime(data.lastSeen)}</p>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Attack Types</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(data.attackTypes || []).length > 0 ? (
                    data.attackTypes.map((type) => (
                      <StatusPill key={type} styleClass={SEVERITY_STYLES.high}>
                        {type}
                      </StatusPill>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400">No attack types recorded.</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">User Agent</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-700 dark:text-slate-300">{data.userAgent || "â€”"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Notes</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{data.notes || "No analyst notes recorded."}</p>
                </div>
              </div>

              {data.recentEvents?.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Recent Events</p>
                  <div className="mt-1.5 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                    {data.recentEvents.map((event) => (
                      <div
                        key={event.id}
                        className="flex flex-col gap-1 border-b border-slate-100 px-3.5 py-2.5 text-xs last:border-b-0 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{event.attackType}</p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {event.method} {event.endpoint}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{formatDateTime(event.timestamp)}</span>
                          <StatusPill styleClass={ACTION_STYLES[String(event.action || "").toLowerCase()] || ACTION_STYLES.logged}>{event.action}</StatusPill>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">No inspection details were returned for this IP address.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Close
          </button>
          {canManageBlocks && blocked && (
            <button
              type="button"
              onClick={onUnblock}
              disabled={blocking || inspect.loading || !data}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
            >
              {blocking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Unlock className="h-3.5 w-3.5" />}
              {blocking ? "Updating..." : "Unblock IP"}
            </button>
          )}
          {canManageBlocks && !blocked && (
            <button
              type="button"
              onClick={onBlock}
              disabled={blocking || inspect.loading || !data}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              {blocking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
              {blocking ? "Blocking..." : "Block IP"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function BlockIpModal({ open, ip, submitting, onClose, onConfirm }) {
  const [mode, setMode] = useState("temporary");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) return;
    setMode("temporary");
    setDurationMinutes("60");
    setReason("");
  }, [open, ip]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const parsedDuration = Number.parseInt(durationMinutes, 10);
  const durationValid = mode === "permanent" || (Number.isFinite(parsedDuration) && parsedDuration > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={`Block ${ip}`}>
      <button
        type="button"
        aria-label="Close block dialog"
        onClick={submitting ? undefined : onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-slate-900/50 backdrop-blur-sm dark:bg-black/70"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <Ban className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Block IP address</h2>
              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">{ip}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={submitting ? undefined : onClose}
            disabled={submitting}
            aria-label="Close block dialog"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Block type</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("temporary")}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                  mode === "temporary"
                    ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-200"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                )}
              >
                <span className="block font-semibold">Temporary block</span>
                <span className="mt-0.5 block opacity-80">Automatically expires after a duration.</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("permanent")}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                  mode === "permanent"
                    ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                )}
              >
                <span className="block font-semibold">Permanent block</span>
                <span className="mt-0.5 block opacity-80">Requires confirmation and stays active until removed.</span>
              </button>
            </div>
          </div>

          {mode === "temporary" && (
            <div>
              <label htmlFor="block-duration" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Duration (minutes)
              </label>
              <input
                id="block-duration"
                type="number"
                min="1"
                max="525600"
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-500/20"
              />
            </div>
          )}

          <div>
            <label htmlFor="block-reason" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Reason (optional)
            </label>
            <textarea
              id="block-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why is this IP being blocked?"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-500/20"
            />
          </div>

          {mode === "permanent" && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              Permanent blocks do not expire automatically. You will be asked to confirm before the block is applied.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || !durationValid}
            onClick={() =>
              onConfirm({
                permanent: mode === "permanent",
                durationMinutes: mode === "permanent" ? null : parsedDuration,
                reason: reason.trim(),
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
            {submitting ? "Blocking..." : mode === "permanent" ? "Continue to confirm" : "Apply temporary block"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SecurityDashboard() {
  const { isDark } = useTheme();
  const user = useAuthStore((state) => state.user);
  const canManageBlocks = can(user?.role, "security:block_ip");

  const [overview, setOverview] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [offenders, setOffenders] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventsMeta, setEventsMeta] = useState({ current_page: 1, last_page: 1, per_page: 25, total: 0, from: 0, to: 0 });

  const [timeframe, setTimeframe] = useState("1h");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pollError, setPollError] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [offendersLoading, setOffendersLoading] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("threats");
  const [blockedIps, setBlockedIps] = useState({});
  const [blockingIp, setBlockingIp] = useState(null);
  const [blockNotice, setBlockNotice] = useState(null);
  const [serverBlockPermissionDenied, setServerBlockPermissionDenied] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [eventFilters, setEventFilters] = useState({
    severity: "",
    event_type: "",
    ip: "",
    page: 1,
    per_page: 25,
  });
  const [ipSearchInput, setIpSearchInput] = useState("");

  const [inspect, setInspect] = useState({
    open: false,
    loading: false,
    ip: null,
    data: null,
    error: null,
  });
  const [blockModal, setBlockModal] = useState({ open: false, ip: null, submitting: false });

  const overviewRef = useRef(null);
  const timelineRef = useRef(null);
  const offendersRef = useRef(null);
  const pollTimerRef = useRef(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    overviewRef.current = overview;
  }, [overview]);
  useEffect(() => {
    timelineRef.current = timeline;
  }, [timeline]);
  useEffect(() => {
    offendersRef.current = offenders;
  }, [offenders]);

  const syncBlockedMapFromOffenders = useCallback((items) => {
    setBlockedIps((prev) => {
      const next = { ...prev };
      (items || []).forEach((offender) => {
        if (String(offender.status || "").toLowerCase() === "blocked") {
          next[offender.ip] = {
            blocked: true,
            until: offender?.block?.expires_at ?? offender?.block?.expiresAt ?? next[offender.ip]?.until ?? null,
          };
        }
      });
      return next;
    });
  }, []);

  const loadOverview = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setRefreshing(true);
    try {
      const data = await fetchSecurityOverview({ range: timeframe, signal });
      setOverview(data);
      setPollError(null);
      setLastUpdated(new Date().toISOString());
      return data;
    } catch (error) {
      if (isAbortError(error)) return null;
      if (error.status === 403) {
        setPollError("You do not have permission to view some security data.");
      } else if (error.status === 401) {
        setPollError("Your session has expired. Please sign in again.");
      } else {
        setPollError(error.message || "Unable to refresh security overview.");
      }
      if (!overviewRef.current) throw error;
      return null;
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, [timeframe]);

  const loadTimeline = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setTimelineLoading(true);
    try {
      const data = await fetchSecurityTimeseries({ range: timeframe, signal });
      setTimeline(data);
      setPollError((prev) => (prev && prev.includes("timeline") ? null : prev));
      return data;
    } catch (error) {
      if (isAbortError(error)) return null;
      if (!timelineRef.current) {
        setPollError(error.message || "Unable to load attack timeline.");
      } else {
        setPollError(error.message || "Unable to refresh attack timeline. Showing last known data.");
      }
      return null;
    } finally {
      if (!silent) setTimelineLoading(false);
    }
  }, [timeframe]);

  const loadOffenders = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setOffendersLoading(true);
    try {
      const range = timeframe === "7d" ? "7d" : "24h";
      const data = await fetchSecurityOffenders({ range, limit: 10, signal });
      const nextOffenders = data.offenders || [];
      setOffenders(nextOffenders);
      syncBlockedMapFromOffenders(nextOffenders);
      return nextOffenders;
    } catch (error) {
      if (isAbortError(error)) return null;
      if (!offendersRef.current?.length) {
        setPollError(error.message || "Unable to load offenders.");
      } else {
        setPollError(error.message || "Unable to refresh offenders. Showing last known data.");
      }
      return null;
    } finally {
      if (!silent) setOffendersLoading(false);
    }
  }, [timeframe, syncBlockedMapFromOffenders]);

  const loadEvents = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setEventsLoading(true);
    try {
      const result = await fetchSecurityEvents({
        range: timeframe,
        severity: eventFilters.severity || undefined,
        event_type: eventFilters.event_type || undefined,
        ip: eventFilters.ip || undefined,
        page: eventFilters.page,
        per_page: eventFilters.per_page,
        signal,
      });
      setEvents(result.items || []);
      setEventsMeta(result.meta || { current_page: 1, last_page: 1, per_page: 25, total: 0, from: 0, to: 0 });
      return result;
    } catch (error) {
      if (isAbortError(error)) return null;
      setPollError(error.message || "Unable to load security events. Showing last known data.");
      return null;
    } finally {
      if (!silent) setEventsLoading(false);
    }
  }, [timeframe, eventFilters]);

  const loadAuditLog = useCallback(async ({ signal, silent = false } = {}) => {
    if (!silent) setAuditLoading(true);
    try {
      const logs = await fetchAdminAuditLog(12, { signal });
      setAuditLog(Array.isArray(logs) ? logs : []);
      return logs;
    } catch (error) {
      if (isAbortError(error)) return null;
      return null;
    } finally {
      if (!silent) setAuditLoading(false);
    }
  }, []);

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    const controller = new AbortController();
    const { signal } = controller;

    if (!silent) {
      setLoading((prev) => prev && !hasLoadedRef.current);
      setRefreshing(hasLoadedRef.current);
    }

    try {
      const [overviewResult, timelineResult, offendersResult, eventsResult] = await Promise.all([
        fetchSecurityOverview({ range: timeframe, signal }),
        fetchSecurityTimeseries({ range: timeframe, signal }),
        fetchSecurityOffenders({ range: timeframe === "7d" ? "7d" : "24h", limit: 10, signal }),
        fetchSecurityEvents({
          range: timeframe,
          severity: eventFilters.severity || undefined,
          event_type: eventFilters.event_type || undefined,
          ip: eventFilters.ip || undefined,
          page: eventFilters.page,
          per_page: eventFilters.per_page,
          signal,
        }),
      ]);

      setOverview(overviewResult);
      setTimeline(timelineResult);
      setOffenders(offendersResult.offenders || []);
      syncBlockedMapFromOffenders(offendersResult.offenders || []);
      setEvents(eventsResult.items || []);
      setEventsMeta(eventsResult.meta || { current_page: 1, last_page: 1, per_page: 25, total: 0, from: 0, to: 0 });
      setLastUpdated(new Date().toISOString());
      setPollError(null);
      hasLoadedRef.current = true;

      fetchAdminAuditLog(12, { signal })
        .then((logs) => {
          if (!signal.aborted) setAuditLog(Array.isArray(logs) ? logs : []);
        })
        .catch(() => {});
    } catch (error) {
      if (isAbortError(error)) return () => controller.abort();
      const message = error?.message || "Unable to load security telemetry.";
      if (hasLoadedRef.current) {
        setPollError(message);
      } else {
        setPollError(message);
      }
      if (error?.status === 403) {
        setServerBlockPermissionDenied(true);
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }

    return () => controller.abort();
  }, [timeframe, eventFilters, syncBlockedMapFromOffenders]);

  useEffect(() => {
    let cleanup = () => {};
    (async () => {
      cleanup = (await loadAll({ silent: hasLoadedRef.current })) || (() => {});
    })();
    return () => {
      if (typeof cleanup === "function") cleanup();
    };
  }, [loadAll]);

  useEffect(() => {
    const controller = new AbortController();

    const poll = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const [overviewResult, timelineResult, offendersResult] = await Promise.all([
          fetchSecurityOverview({ range: timeframe, signal: controller.signal }),
          fetchSecurityTimeseries({ range: timeframe, signal: controller.signal }),
          fetchSecurityOffenders({ range: timeframe === "7d" ? "7d" : "24h", limit: 10, signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;
        setOverview(overviewResult);
        setTimeline(timelineResult);
        setOffenders(offendersResult.offenders || []);
        syncBlockedMapFromOffenders(offendersResult.offenders || []);
        setLastUpdated(new Date().toISOString());
        setPollError(null);
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) return;
        if (error?.status === 401) {
          setPollError("Your session has expired. Please sign in again.");
          return;
        }
        setPollError(error?.message || "Live refresh failed. Showing last known data.");
      }
    };

    pollTimerRef.current = window.setInterval(poll, SECURITY_POLL_INTERVAL_MS);

    return () => {
      controller.abort();
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [timeframe, syncBlockedMapFromOffenders]);

  useEffect(() => {
    const controller = new AbortController();
    setEventsLoading(true);
    fetchSecurityEvents({
      range: timeframe,
      severity: eventFilters.severity || undefined,
      event_type: eventFilters.event_type || undefined,
      ip: eventFilters.ip || undefined,
      page: eventFilters.page,
      per_page: eventFilters.per_page,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setEvents(result.items || []);
        setEventsMeta(result.meta || { current_page: 1, last_page: 1, per_page: 25, total: 0, from: 0, to: 0 });
      })
      .catch((error) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setPollError(error?.message || "Unable to load security events. Showing last known data.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setEventsLoading(false);
      });

    return () => controller.abort();
  }, [timeframe, eventFilters.severity, eventFilters.event_type, eventFilters.ip, eventFilters.page, eventFilters.per_page]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setPollError(null);
    const controller = new AbortController();
    try {
      const [overviewResult, timelineResult, offendersResult, eventsResult, auditResult] = await Promise.all([
        fetchSecurityOverview({ range: timeframe, signal: controller.signal }),
        fetchSecurityTimeseries({ range: timeframe, signal: controller.signal }),
        fetchSecurityOffenders({ range: timeframe === "7d" ? "7d" : "24h", limit: 10, signal: controller.signal }),
        fetchSecurityEvents({
          range: timeframe,
          severity: eventFilters.severity || undefined,
          event_type: eventFilters.event_type || undefined,
          ip: eventFilters.ip || undefined,
          page: eventFilters.page,
          per_page: eventFilters.per_page,
          signal: controller.signal,
        }),
        fetchAdminAuditLog(12, { signal: controller.signal }).catch(() => null),
      ]);

      setOverview(overviewResult);
      setTimeline(timelineResult);
      setOffenders(offendersResult.offenders || []);
      syncBlockedMapFromOffenders(offendersResult.offenders || []);
      setEvents(eventsResult.items || []);
      setEventsMeta(eventsResult.meta || { current_page: 1, last_page: 1, per_page: 25, total: 0, from: 0, to: 0 });
      if (Array.isArray(auditResult)) setAuditLog(auditResult);
      setLastUpdated(new Date().toISOString());
      setPollError(null);
      showToast("success", "Security data refreshed.");
    } catch (error) {
      if (isAbortError(error)) return;
      setPollError(error?.message || "Unable to refresh security telemetry.");
      if (error?.status === 403) setServerBlockPermissionDenied(true);
    } finally {
      setRefreshing(false);
    }
  }, [timeframe, eventFilters, syncBlockedMapFromOffenders]);

  const handleApplyIpFilter = useCallback(() => {
    setEventFilters((prev) => ({ ...prev, ip: ipSearchInput.trim(), page: 1 }));
  }, [ipSearchInput]);

  const handleClearFilters = useCallback(() => {
    setIpSearchInput("");
    setEventFilters({ severity: "", event_type: "", ip: "", page: 1, per_page: 25 });
  }, []);

  const openBlockModal = useCallback((offender) => {
    const ip = offender?.ip;
    if (!ip) return;
    if (!canManageBlocks) {
      showToast("warning", "Admin access required.");
      return;
    }
    setBlockModal({ open: true, ip, submitting: false });
  }, [canManageBlocks]);

  const closeBlockModal = useCallback(() => {
    setBlockModal((prev) => (prev.submitting ? prev : { open: false, ip: null, submitting: false }));
  }, []);

  const handleConfirmBlock = useCallback(async ({ permanent, durationMinutes, reason }) => {
    const ip = blockModal.ip;
    if (!ip) return;

    if (!canManageBlocks) {
      showToast("error", "Admin access required.");
      return;
    }

    if (permanent) {
      const confirmResult = await Swal.fire({
        icon: "warning",
        title: "Permanently block this IP?",
        html: `<div style="text-align:left">` +
          `<p><strong>${ip}</strong> will be blocked until you manually unblock it.</p>` +
          `<p style="margin-top:8px;opacity:.85">This action can affect legitimate traffic if the IP is shared or misidentified.</p>` +
          `</div>`,
        showCancelButton: true,
        confirmButtonText: "Yes, block permanently",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#dc2626",
        reverseButtons: true,
        focusCancel: true,
      });
      if (!confirmResult.isConfirmed) return;
    }

    setBlockModal((prev) => ({ ...prev, submitting: true }));
    setBlockingIp(ip);
    setBlockNotice(null);

    try {
      const result = await blockIp({
        ip,
        reason: reason || (permanent ? "Permanently blocked from Security Dashboard" : "Temporarily blocked from Security Dashboard"),
        permanent,
        duration_minutes: permanent ? undefined : durationMinutes,
      });

      setBlockedIps((prev) => ({
        ...prev,
        [ip]: { blocked: true, until: result.until ?? result.expires_at ?? null, permanent: Boolean(result.permanent) },
      }));
      setOffenders((prev) => prev.map((item) => (item.ip === ip ? { ...item, status: "blocked" } : item)));
      setBlockNotice({
        tone: "success",
        ip,
        until: result.until ?? result.expires_at ?? null,
        message: result.message || `${ip} was blocked.`,
      });
      showToast("success", result.message || `${ip} was blocked.`);
      setBlockModal({ open: false, ip: null, submitting: false });
    } catch (error) {
      if (isAbortError(error)) return;
      if (error?.status === 403) {
        setServerBlockPermissionDenied(true);
        setBlockNotice({ tone: "error", ip, message: "Admin access required." });
        showToast("error", "Admin access required.");
      } else {
        setBlockNotice({ tone: "error", ip, message: error?.message || `Unable to block ${ip}.` });
        showToast("error", error?.message || `Unable to block ${ip}.`);
      }
      setBlockModal((prev) => ({ ...prev, submitting: false }));
    } finally {
      setBlockingIp(null);
    }
  }, [blockModal.ip, canManageBlocks]);

  const handleUnblock = useCallback(async (offender) => {
    const ip = offender?.ip;
    if (!ip) return;
    if (!canManageBlocks) {
      showToast("warning", "Admin access required.");
      return;
    }

    const confirmResult = await Swal.fire({
      icon: "question",
      title: "Unblock this IP?",
      text: `${ip} will be allowed to access the system again.`,
      showCancelButton: true,
      confirmButtonText: "Unblock IP",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#059669",
      reverseButtons: true,
    });
    if (!confirmResult.isConfirmed) return;

    setBlockingIp(ip);
    setBlockNotice(null);
    try {
      const result = await unblockIp(ip);
      setBlockedIps((prev) => {
        const next = { ...prev };
        delete next[ip];
        return next;
      });
      setOffenders((prev) =>
        prev.map((item) => (item.ip === ip ? { ...item, status: item.status === "blocked" ? "monitoring" : item.status } : item))
      );
      setBlockNotice({ tone: "success", ip, message: result.message || `${ip} was unblocked.` });
      showToast("success", result.message || `${ip} was unblocked.`);
    } catch (error) {
      if (isAbortError(error)) return;
      if (error?.status === 403) {
        setServerBlockPermissionDenied(true);
        setBlockNotice({ tone: "error", ip, message: "Admin access required." });
        showToast("error", "Admin access required.");
      } else {
        setBlockNotice({ tone: "error", ip, message: error?.message || `Unable to unblock ${ip}.` });
        showToast("error", error?.message || `Unable to unblock ${ip}.`);
      }
    } finally {
      setBlockingIp(null);
    }
  }, [canManageBlocks]);

  const handleInspect = useCallback(async (ip) => {
    if (!ip) return;
    setInspect({ open: true, loading: true, ip, data: null, error: null });
    try {
      const result = await inspectIp(ip);
      setInspect((prev) => {
        if (prev.ip !== ip) return prev;
        if (!result) {
          return { ...prev, loading: false, error: "No inspection details were returned for this IP address." };
        }
        return { ...prev, loading: false, data: result, error: null };
      });
    } catch (error) {
      if (isAbortError(error)) return;
      setInspect((prev) =>
        prev.ip === ip
          ? { ...prev, loading: false, error: error?.message || `Unable to inspect ${ip}.` }
          : prev
      );
    }
  }, []);

  const closeInspect = useCallback(() => {
    setInspect({ open: false, loading: false, ip: null, data: null, error: null });
  }, []);

  const metrics = overview?.metrics;
  const thresholds = overview?.thresholds || SECURITY_THRESHOLDS;
  const webhookSummary = overview?.webhookAlertSummary;

  const kpiCards = useMemo(() => buildKpiCards(overview), [overview]);
  const health = useMemo(() => (metrics ? computeOverallAttackHealth(metrics, thresholds) : null), [metrics, thresholds]);

  const displayedOffenders = useMemo(
    () =>
      (offenders || []).map((offender) => {
        const local = blockedIps[offender.ip];
        if (local?.blocked) {
          return { ...offender, status: "blocked", block: { ...(offender.block || {}), expires_at: local.until ?? offender?.block?.expires_at ?? null } };
        }
        return offender;
      }),
    [offenders, blockedIps]
  );

  const points = timeline?.points || [];
  const totals = timeline?.totals;
  const chartGridColor = isDark ? "#1e293b" : "#f1f5f9";
  const chartAxisColor = isDark ? "#94a3b8" : "#64748b";
  const chartCursorColor = isDark ? "#334155" : "#cbd5e1";

  const tabs = [
    { id: "threats", label: "Live Threat Feed", icon: Activity, count: eventsMeta.total ?? events.length },
    { id: "offenders", label: "Top Offenders", icon: ShieldAlert, count: displayedOffenders.length },
    { id: "audit", label: "Admin Audit Log", icon: ScrollText, count: auditLog.length },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Security Dashboard</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </span>
                  Live monitoring
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Monitor active attacks, blocked traffic, and administrative changes across the workspace.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:shrink-0">
            {lastUpdated && (
              <span className="hidden items-center gap-1 text-xs text-slate-500 dark:text-slate-400 md:inline-flex" title={formatFullDateTime(lastUpdated)}>
                <Clock className="h-3.5 w-3.5" />
                Updated {formatRelative(lastUpdated)}
              </span>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              Refresh
            </button>
          </div>
        </header>

        {pollError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Live data may be stale</p>
                <p className="mt-0.5 opacity-90">{pollError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-300/70 px-2 py-1 font-semibold transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:hover:bg-amber-500/20"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {loading && !overview ? (
          <div className="space-y-6">
            <section aria-label="Loading security key performance indicators">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <KpiCardSkeleton key={index} />
                ))}
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="h-24 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="flex-1 space-y-3">
                  <div className="h-3 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-6 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-full max-w-xl animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
              <div className="mt-5 h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-72 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="h-9 w-44 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-[320px] animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
            </section>
          </div>
        ) : !overview ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Security telemetry unavailable</h2>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
              {pollError || "The dashboard could not load security data. Retry the request or check the API service."}
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              Retry
            </button>
          </div>
        ) : (
          <>
            <section aria-label="Security key performance indicators">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
                {kpiCards.map((card) => (
                  <KpiCard key={card.key} card={card} />
                ))}
              </div>
            </section>

            <OverallHealthSection health={health} overview={overview} isDark={isDark} />

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <Activity className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Traffic vs. Blocked Attacks</h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Normal requests compared with blocked 401, 403, and 429 attack traffic.
                    </p>
                    {totals && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-indigo-500" />
                          Normal Requests: <span className="font-semibold text-slate-700 dark:text-slate-200">{formatNumber(totals.normal)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-rose-500" />
                          Blocked Attacks: <span className="font-semibold text-slate-700 dark:text-slate-200">{formatNumber(totals.blocked)}</span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    role="group"
                    aria-label="Chart timeframe"
                    className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {SECURITY_TIMEFRAMES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTimeframe(item.id)}
                        aria-pressed={timeframe === item.id}
                        title={item.description}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                          timeframe === item.id
                            ? "bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-blue-300"
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {points.length === 0 && !timelineLoading ? (
                <div className="flex h-[320px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-200 text-center dark:border-slate-700">
                  <Activity className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                  <p className="text-xs text-slate-500 dark:text-slate-400">No traffic samples available for this timeframe.</p>
                </div>
              ) : (
                <div className="relative h-[320px] w-full min-w-0">
                  {timelineLoading && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/65 backdrop-blur-[1px] dark:bg-slate-900/65">
                      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Updating timeline...
                      </div>
                    </div>
                  )}
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={points} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="securityNormalFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4F46E5" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#4F46E5" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="securityAttackFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F43F5E" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#F43F5E" stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} strokeOpacity={0.7} />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: chartAxisColor, fontSize: 12 }} tickMargin={10} minTickGap={24} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: chartAxisColor, fontSize: 12 }} width={56} allowDecimals={false} />
                      <Tooltip content={<AttackTimelineTooltip />} cursor={{ stroke: chartCursorColor, strokeWidth: 1 }} />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12, color: chartAxisColor }} iconType="circle" />
                      <Area
                        type="monotone"
                        dataKey="normal"
                        name="Normal Requests"
                        stroke="#4F46E5"
                        strokeWidth={2}
                        fill="url(#securityNormalFill)"
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 2, stroke: isDark ? "#0f172a" : "#ffffff" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="blocked"
                        name="Blocked Attacks (401/403/429)"
                        stroke="#F43F5E"
                        strokeWidth={2}
                        fill="url(#securityAttackFill)"
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 2, stroke: isDark ? "#0f172a" : "#ffffff" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div role="tablist" aria-label="Security details" className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        id={`security-tab-${tab.id}`}
                        aria-selected={isActive}
                        aria-controls={`security-panel-${tab.id}`}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                          isActive
                            ? "bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-blue-300"
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {tab.label}
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            isActive
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                              : "bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                          )}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {activeTab === "threats" && events[0] && <span title={formatFullDateTime(events[0].timestamp)}>Latest event {formatRelative(events[0].timestamp)}</span>}
                  {activeTab === "offenders" && (
                    <span>
                      {Object.keys(blockedIps).length} blocked IP{Object.keys(blockedIps).length === 1 ? "" : "s"} in this view
                    </span>
                  )}
                  {activeTab === "audit" && (
                    <span>
                      Showing {auditLog.length} latest administrative change{auditLog.length === 1 ? "" : "s"}
                    </span>
                  )}
                  {webhookSummary && (
                    <span className="inline-flex items-center gap-1">
                      <Webhook className="h-3 w-3" />
                      {formatNumber(webhookSummary.total)} webhook alerts
                    </span>
                  )}
                </div>
              </div>

              {activeTab === "threats" && (
                <div className="border-b border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/30">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
                    <div>
                      <label htmlFor="security-severity" className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Severity
                      </label>
                      <select
                        id="security-severity"
                        value={eventFilters.severity}
                        onChange={(event) => setEventFilters((prev) => ({ ...prev, severity: event.target.value, page: 1 }))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-500/20"
                      >
                        {SEVERITY_OPTIONS.map((option) => (
                          <option key={option.value || "all"} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="security-event-type" className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Event type
                      </label>
                      <select
                        id="security-event-type"
                        value={eventFilters.event_type}
                        onChange={(event) => setEventFilters((prev) => ({ ...prev, event_type: event.target.value, page: 1 }))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-500/20"
                      >
                        {EVENT_TYPE_OPTIONS.map((option) => (
                          <option key={option.value || "all"} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="xl:col-span-2">
                      <label htmlFor="security-ip-search" className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        IP search
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            id="security-ip-search"
                            type="text"
                            value={ipSearchInput}
                            onChange={(event) => setIpSearchInput(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                handleApplyIpFilter();
                              }
                            }}
                            placeholder="e.g. 203.0.113.42"
                            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-500/20"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyIpFilter}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Apply
                        </button>
                      </div>
                    </div>

                    <div className="flex items-end gap-2">
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Clear filters
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div role="tabpanel" id={`security-panel-${activeTab}`} aria-labelledby={`security-tab-${activeTab}`}>
                {activeTab === "threats" && (
                  <>
                    <ThreatFeedTable threats={events} loading={eventsLoading && !events.length} />
                    <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
                      <p>
                        Showing {formatNumber(eventsMeta.from || (events.length ? 1 : 0))}â€“{formatNumber(eventsMeta.to || events.length)} of {formatNumber(eventsMeta.total || events.length)}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEventFilters((prev) => ({ ...prev, page: Math.max(1, (prev.page || 1) - 1) }))}
                          disabled={eventsLoading || (eventsMeta.current_page || 1) <= 1}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Previous
                        </button>
                        <span className="min-w-[90px] text-center">
                          Page {formatNumber(eventsMeta.current_page || 1)} of {formatNumber(eventsMeta.last_page || 1)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEventFilters((prev) => ({
                              ...prev,
                              page: Math.min(eventsMeta.last_page || prev.page || 1, (prev.page || 1) + 1),
                            }))
                          }
                          disabled={eventsLoading || (eventsMeta.current_page || 1) >= (eventsMeta.last_page || 1)}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === "offenders" && (
                  <OffendersTable
                    offenders={displayedOffenders}
                    loading={offendersLoading && !offenders.length}
                    blockedIps={blockedIps}
                    blockingIp={blockingIp}
                    blockNotice={blockNotice}
                    canManageBlocks={canManageBlocks}
                    onBlock={openBlockModal}
                    onUnblock={handleUnblock}
                    onInspect={handleInspect}
                    onDismissNotice={() => setBlockNotice(null)}
                  />
                )}

                {activeTab === "audit" && <AuditLogTable logs={auditLog} loading={auditLoading && !auditLog.length} />}
              </div>
            </section>
          </>
        )}
      </div>

      <InspectModal
        inspect={inspect}
        blocked={Boolean(inspect.ip && (blockedIps[inspect.ip]?.blocked || displayedOffenders.find((o) => o.ip === inspect.ip)?.status === "blocked"))}
        blocking={Boolean(inspect.ip && blockingIp === inspect.ip)}
        canManageBlocks={canManageBlocks}
        onClose={closeInspect}
        onBlock={() => {
          if (inspect.ip) openBlockModal({ ip: inspect.ip });
        }}
        onUnblock={() => {
          if (inspect.ip) handleUnblock({ ip: inspect.ip });
        }}
      />

      <BlockIpModal
        open={blockModal.open}
        ip={blockModal.ip}
        submitting={blockModal.submitting}
        onClose={closeBlockModal}
        onConfirm={handleConfirmBlock}
      />
    </div>
  );
}
