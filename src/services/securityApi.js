import apiClient from "./api";

const etagCache = new Map();

export const SECURITY_POLL_INTERVAL_MS = 30000;

export const SECURITY_ENDPOINTS = Object.freeze({
  overview: "/security/overview",
  timeseries: "/security/timeseries",
  events: "/security/events",
  offenders: "/security/offenders",
  ipBlocks: "/security/ip-blocks",
  blockIp: "/security/ip-blocks",
  unblockIp: (ip) => `/security/ip-blocks/${encodeURIComponent(ip)}`,
  inspectOffender: (ip) => `/security/offenders/${encodeURIComponent(ip)}`,
  auditLog: "/security/audit-log",
  webhookAlerts: "/security/webhooks/alerts",
});

export const SECURITY_TIMEFRAMES = [
  { id: "15m", label: "15m", description: "Last 15 minutes" },
  { id: "1h", label: "1h", description: "Last hour" },
  { id: "24h", label: "24h", description: "Last 24 hours" },
  { id: "7d", label: "7d", description: "Last 7 days" },
];

export const SECURITY_THRESHOLDS = Object.freeze({
  activeAlerts: { healthyMax: 3, elevatedMax: 9 },
  failedLogins1h: { healthyMax: 50, elevatedMax: 150 },
  rateLimited1h: { healthyMax: 300, elevatedMax: 800 },
  errorRate5xx: { healthyMax: 1, elevatedMax: 3 },
});

export const OVERALL_HEALTH_THRESHOLDS = Object.freeze({
  healthyMin: 85,
  elevatedMin: 60,
});

export const KPI_WEIGHTS = Object.freeze({
  systemStatus: 0.22,
  firewallStatus: 0.18,
  activeAlerts: 0.15,
  failedLogins1h: 0.15,
  rateLimited1h: 0.15,
  errorRate5xx: 0.15,
});

const KPI_KEYS = Object.keys(KPI_WEIGHTS);

function toNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function toNullableNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toStringValue(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const str = String(value);
  return str.trim() === "" ? fallback : str;
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeRange(range) {
  return SECURITY_TIMEFRAMES.some((item) => item.id === range) ? range : "1h";
}

function normalizeStatus(value) {
  const raw = String(value || "").toLowerCase().trim();
  if (["healthy", "ok", "operational", "active", "normal"].includes(raw)) return "healthy";
  if (["critical", "down", "inactive", "compromised"].includes(raw)) return "critical";
  if (["elevated", "warning", "degraded", "watch", "monitoring"].includes(raw)) return "elevated";
  return "elevated";
}

function cacheKey(url, params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.append(key, String(value));
  });
  const qs = search.toString();
  return `${url}${qs ? `?${qs}` : ""}`;
}

function getCached(key) {
  return etagCache.get(key) || null;
}

function setCached(key, etag, data) {
  if (!key) return;
  etagCache.set(key, { etag: etag || null, data });
}

function normalizeError(error) {
  const status = error?.response?.status ?? null;
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    (status === 401
      ? "Your session has expired. Please sign in again."
      : status === 403
        ? "You do not have permission to perform this action."
        : status >= 500
          ? "The security service is temporarily unavailable."
          : error?.message || "An unexpected error occurred.");

  const normalized = new Error(message);
  normalized.status = status;
  normalized.isNetworkError = !error?.response;
  normalized.original = error;
  normalized.data = error?.response?.data ?? null;
  return normalized;
}

async function getWithEtag(url, { params = {}, signal } = {}) {
  const key = cacheKey(url, params);
  const cached = getCached(key);
  const headers = {};

  if (cached?.etag) {
    headers["If-None-Match"] = cached.etag;
  }

  try {
    const response = await apiClient.get(url, {
      params,
      signal,
      headers,
      validateStatus: (status) => (status >= 200 && status < 300) || status === 304,
    });

    if (response.status === 304) {
      if (cached?.data !== undefined && cached?.data !== null) {
        return { data: cached.data, status: 304, etag: cached.etag || null, notModified: true };
      }
      const fresh = await apiClient.get(url, { params, signal });
      const freshEtag = fresh.headers?.etag || null;
      setCached(key, freshEtag, fresh.data);
      return { data: fresh.data, status: fresh.status, etag: freshEtag, notModified: false };
    }

    const etag = response.headers?.etag || null;
    setCached(key, etag, response.data);
    return { data: response.data, status: response.status, etag, notModified: false };
  } catch (error) {
    if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") {
      throw error;
    }
    throw normalizeError(error);
  }
}

function normalizeOverview(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const metricsSource = source.metrics && typeof source.metrics === "object" ? source.metrics : {};
  const baselinesSource = source.baselines && typeof source.baselines === "object" ? source.baselines : {};
  const firewallSource = source.firewall && typeof source.firewall === "object" ? source.firewall : {};
  const alertBreakdownSource =
    source.alert_breakdown && typeof source.alert_breakdown === "object"
      ? source.alert_breakdown
      : source.alertBreakdown && typeof source.alertBreakdown === "object"
        ? source.alertBreakdown
        : {};

  const activeAlerts = toNumber(
    source.active_alerts ?? metricsSource.activeAlerts ?? alertBreakdownSource.total,
    0
  );
  const failedLogins = toNumber(source.failed_logins ?? metricsSource.failedLogins1h, 0);
  const rateLimited = toNumber(source.rate_limited_429 ?? metricsSource.rateLimited1h, 0);
  const server5xx = toNumber(source.server_5xx, 0);
  const totalRequests = toNumber(source.total_requests, 0);
  const errorRate = totalRequests > 0 ? (server5xx / totalRequests) * 100 : toNumber(metricsSource.errorRate5xx, 0);

  const uptimePct = toNullableNumber(
    metricsSource?.systemStatus?.uptimePct ?? source.system_uptime_pct ?? baselinesSource.systemUptimePct
  );
  const firewallEfficacy = toNullableNumber(
    metricsSource?.firewallStatus?.efficacyPct ??
      firewallSource.efficacy_pct ??
      firewallSource.efficacyPct ??
      baselinesSource.firewallEfficacyPct
  );

  const systemState = normalizeStatus(
    metricsSource?.systemStatus?.state ?? (source.status_label === "critical" ? "critical" : source.status_label === "elevated" ? "elevated" : "healthy")
  );
  const firewallState = normalizeStatus(
    metricsSource?.firewallStatus?.state ?? (firewallSource.active === false ? "critical" : "healthy")
  );

  const deltas = source.deltas && typeof source.deltas === "object" ? source.deltas : {};
  const baselineActive = toNullableNumber(
    baselinesSource.activeAlerts ?? (activeAlerts - toNumber(deltas.active_alerts, 0))
  );
  const baselineFailed = toNullableNumber(
    baselinesSource.failedLogins1h ?? (failedLogins - toNumber(deltas.failed_logins, 0))
  );
  const baselineRateLimited = toNullableNumber(
    baselinesSource.rateLimited1h ?? (rateLimited - toNumber(deltas.rate_limited_429, 0))
  );
  const baselineErrorRate = toNullableNumber(
    baselinesSource.errorRate5xx ?? Math.max(0, errorRate - toNumber(deltas.server_5xx, 0) * 0.1)
  );

  const webhookSummarySource =
    source.webhook_alert_summary && typeof source.webhook_alert_summary === "object"
      ? source.webhook_alert_summary
      : source.webhookAlertSummary && typeof source.webhookAlertSummary === "object"
        ? source.webhookAlertSummary
        : {};

  return {
    range: normalizeRange(source.range),
    from: source.from ?? null,
    to: source.to ?? null,
    generatedAt: source.generatedAt ?? source.generated_at ?? new Date().toISOString(),
    healthScore: toNumber(source.health_score ?? source.score, 0),
    statusLabel: toStringValue(source.status_label ?? source.status, "elevated"),
    metrics: {
      systemStatus: {
        value: toStringValue(metricsSource?.systemStatus?.value, systemState === "healthy" ? "Operational" : "Degraded"),
        state: systemState,
        uptimePct: uptimePct ?? 99.9,
      },
      firewallStatus: {
        value: toStringValue(metricsSource?.firewallStatus?.value, firewallState === "healthy" ? "Active" : "Inactive"),
        state: firewallState,
        efficacyPct: firewallEfficacy ?? 99.0,
      },
      activeAlerts,
      failedLogins1h: failedLogins,
      rateLimited1h: rateLimited,
      errorRate5xx: Number(errorRate.toFixed(2)),
      blockedProbes: toNumber(source.blocked_probes, 0),
      activeSessions: toNumber(source.active_sessions, 0),
      totalRequests,
    },
    baselines: {
      systemUptimePct: toNullableNumber(baselinesSource.systemUptimePct) ?? 99.9,
      firewallEfficacyPct: toNullableNumber(baselinesSource.firewallEfficacyPct) ?? 99.0,
      activeAlerts: baselineActive ?? activeAlerts,
      failedLogins1h: baselineFailed ?? failedLogins,
      rateLimited1h: baselineRateLimited ?? rateLimited,
      errorRate5xx: baselineErrorRate ?? Number(errorRate.toFixed(2)),
    },
    deltas: {
      activeAlerts: toNumber(deltas.active_alerts, 0),
      failedLogins: toNumber(deltas.failed_logins, 0),
      rateLimited429: toNumber(deltas.rate_limited_429, 0),
      server5xx: toNumber(deltas.server_5xx, 0),
      totalRequests: toNumber(deltas.total_requests, 0),
    },
    thresholds: source.thresholds && typeof source.thresholds === "object" ? source.thresholds : SECURITY_THRESHOLDS,
    alertBreakdown: {
      waf: toNumber(alertBreakdownSource.waf, 0),
      webhook: toNumber(alertBreakdownSource.webhook, 0),
      total: toNumber(alertBreakdownSource.total, activeAlerts),
    },
    webhookAlertSummary: {
      total: toNumber(webhookSummarySource.total, 0),
      critical: toNumber(webhookSummarySource.critical, 0),
      elevated: toNumber(webhookSummarySource.elevated ?? webhookSummarySource.high, 0),
      channels: toArray(webhookSummarySource.channels).map((item) => String(item)),
      lastReceivedAt: webhookSummarySource.lastReceivedAt ?? webhookSummarySource.last_received_at ?? null,
    },
  };
}

function normalizeTimeline(raw, fallbackRange = "1h") {
  const source = raw && typeof raw === "object" ? raw : {};
  const points = toArray(source.points).map((point, index) => {
    const timestamp = point?.timestamp ?? point?.time ?? point?.bucket_start ?? null;
    const label =
      point?.label ||
      (timestamp
        ? new Date(timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
        : `P${index + 1}`);
    const normal = toNumber(point?.normal ?? point?.normal_requests, 0);
    const blocked = toNumber(point?.blocked ?? point?.blocked_attacks, 0);
    const unauthorized = toNumber(point?.unauthorized, 0);
    const forbidden = toNumber(point?.forbidden, 0);
    const rateLimited = toNumber(point?.rateLimited ?? point?.rate_limited ?? point?.rateLimited429, 0);

    return {
      timestamp,
      label,
      normal,
      blocked,
      unauthorized,
      forbidden,
      rateLimited,
    };
  });

  const totalsSource = source.totals && typeof source.totals === "object" ? source.totals : null;
  const totals = totalsSource
    ? {
        normal: toNumber(totalsSource.normal, 0),
        blocked: toNumber(totalsSource.blocked, 0),
      }
    : points.reduce(
        (acc, point) => ({
          normal: acc.normal + point.normal,
          blocked: acc.blocked + point.blocked,
        }),
        { normal: 0, blocked: 0 }
      );

  return {
    range: normalizeRange(source.range ?? source.timeframe ?? fallbackRange),
    from: source.from ?? null,
    to: source.to ?? null,
    bucketSeconds: toNumber(source.bucket_seconds ?? source.bucketSeconds, 0),
    points,
    totals,
  };
}

function normalizeThreat(raw, index = 0) {
  const source = raw && typeof raw === "object" ? raw : {};
  const method = toStringValue(source.method ?? source.request_method, "GET").toUpperCase();
  const endpoint = toStringValue(source.endpoint ?? source.target_path ?? source.path, "/");
  const statusCode = toNullableNumber(source.statusCode ?? source.status_code);
  const severity = toStringValue(source.severity, "low").toLowerCase();
  const action = toStringValue(source.action ?? source.action_taken, "Logged");

  return {
    id: source.id ?? `evt-${index}`,
    timestamp: source.timestamp ?? source.occurred_at ?? source.created_at ?? null,
    ip: toStringValue(source.ip ?? source.source_ip ?? source.ip_address, "unknown"),
    country: toStringValue(source.country, ""),
    method,
    endpoint,
    attackType: toStringValue(source.attackType ?? source.attack_type ?? source.event_type, "Security event"),
    severity,
    action,
    statusCode,
    userAgent: toStringValue(source.userAgent ?? source.user_agent, ""),
  };
}

function normalizeEventsResponse(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const items = toArray(source.data ?? source.events ?? source.threats ?? source.items).map((item, index) =>
    normalizeThreat(item, index)
  );
  const metaSource =
    source.meta && typeof source.meta === "object"
      ? source.meta
      : source.pagination && typeof source.pagination === "object"
        ? source.pagination
        : {};

  const page = toNumber(metaSource.current_page ?? metaSource.page ?? source.page, 1);
  const perPage = toNumber(metaSource.per_page ?? metaSource.perPage ?? source.per_page, items.length || 25);
  const total = toNumber(metaSource.total ?? source.total, items.length);
  const lastPage = toNumber(metaSource.last_page ?? metaSource.lastPage ?? source.last_page, Math.max(1, Math.ceil(total / Math.max(1, perPage))));

  return {
    items,
    meta: {
      current_page: page,
      per_page: perPage,
      total,
      last_page: lastPage,
      from: metaSource.from ?? (items.length ? (page - 1) * perPage + 1 : 0),
      to: metaSource.to ?? (items.length ? (page - 1) * perPage + items.length : 0),
    },
    filters: source.filters && typeof source.filters === "object" ? source.filters : {},
  };
}

function normalizeOffender(raw, index = 0) {
  const source = raw && typeof raw === "object" ? raw : {};
  const ip = toStringValue(source.ip ?? source.source_ip ?? source.ip_address, `unknown-${index}`);
  return {
    ip,
    hits: toNumber(source.hits ?? source.total_hits, 0),
    status: toStringValue(source.status, "monitoring").toLowerCase(),
    country: toStringValue(source.country, ""),
    countryCode: toStringValue(source.countryCode ?? source.country_code, ""),
    asn: toStringValue(source.asn, ""),
    firstSeen: source.firstSeen ?? source.first_seen ?? null,
    lastSeen: source.lastSeen ?? source.last_seen ?? null,
    blockedCount: toNumber(source.blockedCount ?? source.blocked_count, 0),
    topEndpoint: toStringValue(source.topEndpoint ?? source.top_endpoint, ""),
    attackTypes: toArray(source.attackTypes ?? source.attack_types).map((item) => String(item)),
    userAgent: toStringValue(source.userAgent ?? source.user_agent, ""),
    reputationScore: toNumber(source.reputationScore ?? source.reputation_score, 0),
    notes: toStringValue(source.notes, ""),
    block: source.block && typeof source.block === "object" ? source.block : null,
  };
}

function normalizeOffendersResponse(raw, fallbackRange = "24h") {
  const source = raw && typeof raw === "object" ? raw : {};
  const offenders = toArray(source.offenders ?? source.data ?? source.items).map((item, index) =>
    normalizeOffender(item, index)
  );
  return {
    range: normalizeRange(source.range ?? fallbackRange),
    from: source.from ?? null,
    to: source.to ?? null,
    generatedAt: source.generatedAt ?? source.generated_at ?? new Date().toISOString(),
    offenders,
  };
}

function normalizeAuditLog(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const actor = source.actor && typeof source.actor === "object" ? source.actor : {};
  return {
    id: source.id ?? `${source.timestamp ?? "log"}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: source.timestamp ?? source.created_at ?? null,
    actor: {
      name: toStringValue(actor.name, "System"),
      role: toStringValue(actor.role, "system"),
      email: actor.email ?? null,
    },
    category: toStringValue(source.category, "config"),
    action: toStringValue(source.action, "Event"),
    details: toStringValue(source.details ?? source.description, ""),
    ip: source.ip ?? source.ip_address ?? null,
  };
}

export function evaluateKpiHealth(key, metrics, thresholds = SECURITY_THRESHOLDS) {
  if (key === "systemStatus" || key === "firewallStatus") {
    const state = metrics?.[key]?.state;
    if (state === "critical") return "critical";
    if (state === "healthy") return "healthy";
    if (state === "elevated") return "elevated";
    return "elevated";
  }

  const value = Number(metrics?.[key]);
  if (!Number.isFinite(value)) return "elevated";
  const rule = thresholds?.[key];
  if (!rule) return "healthy";
  if (value <= rule.healthyMax) return "healthy";
  if (value <= rule.elevatedMax) return "elevated";
  return "critical";
}

function scoreKpi(key, metrics, thresholds) {
  const status = evaluateKpiHealth(key, metrics, thresholds);

  if (key === "systemStatus" || key === "firewallStatus") {
    if (status === "healthy") return 100;
    if (status === "elevated") return 68;
    return 25;
  }

  const value = Number(metrics?.[key]);
  const rule = thresholds?.[key] || { healthyMax: 0, elevatedMax: 1 };

  if (status === "healthy") return 100;
  if (status === "elevated") {
    const span = Math.max(rule.elevatedMax - rule.healthyMax, 1);
    return 80 - 20 * ((value - rule.healthyMax) / span);
  }

  const span = Math.max(rule.elevatedMax, 1);
  return Math.max(0, 55 - 45 * Math.min(1, (value - rule.elevatedMax) / span));
}

export function computeOverallAttackHealth(metrics, thresholds = SECURITY_THRESHOLDS) {
  const kpiStatus = {};
  let weightedScore = 0;

  KPI_KEYS.forEach((key) => {
    kpiStatus[key] = evaluateKpiHealth(key, metrics, thresholds);
    weightedScore += scoreKpi(key, metrics, thresholds) * KPI_WEIGHTS[key];
  });

  const score = Math.max(0, Math.min(100, Math.round(weightedScore)));
  const status =
    score >= OVERALL_HEALTH_THRESHOLDS.healthyMin
      ? "healthy"
      : score >= OVERALL_HEALTH_THRESHOLDS.elevatedMin
        ? "elevated"
        : "critical";

  const crossed = KPI_KEYS.filter((key) => kpiStatus[key] !== "healthy").map((key) => ({
    key,
    status: kpiStatus[key],
  }));

  return { score, status, kpiStatus, crossed };
}

export async function fetchSecurityOverview({ range = "1h", signal } = {}) {
  const normalizedRange = normalizeRange(range);
  const { data } = await getWithEtag(SECURITY_ENDPOINTS.overview, {
    params: { range: normalizedRange },
    signal,
  });
  return normalizeOverview({ ...data, range: data?.range ?? normalizedRange });
}

export async function fetchSecurityTimeseries({ range = "1h", signal } = {}) {
  const normalizedRange = normalizeRange(range);
  const { data } = await getWithEtag(SECURITY_ENDPOINTS.timeseries, {
    params: { range: normalizedRange },
    signal,
  });
  return normalizeTimeline(data, normalizedRange);
}

export async function fetchAttackTimeline(range = "1h", options = {}) {
  if (range && typeof range === "object") {
    return fetchSecurityTimeseries(range);
  }
  return fetchSecurityTimeseries({ range, ...options });
}

export async function fetchSecurityEvents({
  range,
  severity,
  event_type,
  ip,
  from,
  to,
  page = 1,
  per_page = 25,
  signal,
} = {}) {
  const params = {
    range: range ? normalizeRange(range) : undefined,
    severity: severity || undefined,
    event_type: event_type || undefined,
    ip: ip || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    per_page,
  };

  const { data } = await getWithEtag(SECURITY_ENDPOINTS.events, { params, signal });
  return normalizeEventsResponse(data);
}

export async function fetchThreatFeed(options = {}) {
  if (typeof options === "number") {
    const result = await fetchSecurityEvents({ page: 1, per_page: options });
    return result.items;
  }
  const result = await fetchSecurityEvents(options);
  return result.items;
}

export async function fetchSecurityOffenders({ range = "24h", limit = 10, signal } = {}) {
  const normalizedRange = normalizeRange(range);
  const { data } = await getWithEtag(SECURITY_ENDPOINTS.offenders, {
    params: { range: normalizedRange, limit },
    signal,
  });
  return normalizeOffendersResponse(data, normalizedRange);
}

export async function fetchTopOffenders(limit = 6, options = {}) {
  const result = await fetchSecurityOffenders({ limit, range: options.range || "24h", signal: options.signal });
  return result.offenders;
}

export async function inspectIp(ip, { signal } = {}) {
  if (!ip) throw normalizeError({ message: "An IP address is required for inspection." });

  try {
    const response = await apiClient.get(SECURITY_ENDPOINTS.inspectOffender(ip), { signal });
    const source = response.data && typeof response.data === "object" ? response.data : {};
    const recentEvents = toArray(source.recentEvents ?? source.recent_events ?? source.events).map((item, index) =>
      normalizeThreat(item, index)
    );
    return {
      ...normalizeOffender(source, 0),
      recentEvents,
    };
  } catch (error) {
    if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") throw error;
    throw normalizeError(error);
  }
}

export async function blockIp({ ip, ip_address, reason, expires_at, duration_minutes, permanent = false, signal } = {}) {
  const resolvedIp = toStringValue(ip_address ?? ip, "");
  if (!resolvedIp) throw normalizeError({ message: "An IP address is required to block." });

  const payload = {
    ip_address: resolvedIp,
    reason: reason ? String(reason) : undefined,
    expires_at: expires_at || undefined,
    duration_minutes: duration_minutes ?? undefined,
    permanent: Boolean(permanent),
  };

  try {
    const response = await apiClient.post(SECURITY_ENDPOINTS.ipBlocks, payload, { signal });
    const data = response.data && typeof response.data === "object" ? response.data : {};
    return {
      ...data,
      ip: toStringValue(data.ip ?? data.ip_address ?? resolvedIp, resolvedIp),
      blocked: data.blocked !== false,
      is_active: data.is_active !== false,
      permanent: Boolean(data.permanent ?? (data.expires_at === null && !data.until && permanent)),
      expires_at: data.expires_at ?? data.until ?? null,
      until: data.until ?? data.expires_at ?? null,
      message: toStringValue(data.message, `${resolvedIp} was blocked.`),
      durationMinutes: toNullableNumber(data.durationMinutes ?? data.duration_minutes),
    };
  } catch (error) {
    if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") throw error;
    throw normalizeError(error);
  }
}

export async function temporaryBlockIp({ ip, minutes = 60, reason } = {}) {
  return blockIp({
    ip,
    reason: reason || "Temporarily blocked from Security Dashboard",
    duration_minutes: minutes,
    permanent: false,
  });
}

export async function unblockIp(ip, { signal } = {}) {
  const resolvedIp = toStringValue(ip, "");
  if (!resolvedIp) throw normalizeError({ message: "An IP address is required to unblock." });

  try {
    const response = await apiClient.delete(SECURITY_ENDPOINTS.unblockIp(resolvedIp), { signal });
    const data = response.data && typeof response.data === "object" ? response.data : {};
    return {
      ...data,
      ip: toStringValue(data.ip ?? resolvedIp, resolvedIp),
      blocked: false,
      unblocked: data.unblocked !== false,
      message: toStringValue(data.message, `${resolvedIp} was unblocked.`),
    };
  } catch (error) {
    if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") throw error;
    throw normalizeError(error);
  }
}

export async function fetchAdminAuditLog(limit = 12, { signal } = {}) {
  const { data } = await getWithEtag(SECURITY_ENDPOINTS.auditLog, {
    params: { limit },
    signal,
  });
  const source = data && typeof data === "object" ? data : {};
  const logs = toArray(source.logs ?? source.data ?? source.items).map(normalizeAuditLog);
  return logs;
}

export async function fetchWebhookAlertSummaries(limit = 10, { signal } = {}) {
  const { data } = await getWithEtag(SECURITY_ENDPOINTS.webhookAlerts, {
    params: { limit },
    signal,
  });
  const source = data && typeof data === "object" ? data : {};
  return toArray(source.summaries ?? source.data ?? source.items).map((item, index) => ({
    id: item?.id ?? `wh-${index}`,
    receivedAt: item?.receivedAt ?? item?.received_at ?? item?.timestamp ?? null,
    severity: toStringValue(item?.severity, "elevated"),
    title: toStringValue(item?.title ?? item?.message, "Webhook alert"),
    source: toStringValue(item?.source, "webhook"),
  }));
}

export async function fetchSecurityDashboard({ timeframe = "1h", range, signal } = {}) {
  const resolvedRange = normalizeRange(range ?? timeframe ?? "1h");
  const [overview, timeline, eventsResult, offendersResult, auditLog] = await Promise.all([
    fetchSecurityOverview({ range: resolvedRange, signal }),
    fetchSecurityTimeseries({ range: resolvedRange, signal }),
    fetchSecurityEvents({ range: resolvedRange, page: 1, per_page: 12, signal }),
    fetchSecurityOffenders({ range: resolvedRange === "15m" || resolvedRange === "1h" ? "24h" : resolvedRange, limit: 10, signal }),
    fetchAdminAuditLog(12, { signal }).catch(() => []),
  ]);

  return {
    overview,
    timeline,
    threats: eventsResult.items,
    eventsMeta: eventsResult.meta,
    offenders: offendersResult.offenders,
    auditLog,
    fetchedAt: new Date().toISOString(),
  };
}

export function isAbortError(error) {
  return error?.name === "CanceledError" || error?.code === "ERR_CANCELED" || error?.name === "AbortError";
}