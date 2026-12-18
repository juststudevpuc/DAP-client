import apiClient from "./api";

const MOCK_LATENCY_MS = 220;

// Set VITE_SECURITY_API_MODE=live in .env to read real backend endpoints.
// If the live call fails, the service gracefully falls back to mock data so
// the dashboard layout never breaks while backend contracts are being built.
let liveApiEnabled = import.meta.env.VITE_SECURITY_API_MODE === "live";

export function setSecurityApiEnabled(enabled) {
  liveApiEnabled = Boolean(enabled);
}

export function isSecurityApiEnabled() {
  return liveApiEnabled;
}

export const SECURITY_ENDPOINTS = Object.freeze({
  overview: "/security/overview",
  timeline: "/security/timeline",
  threats: "/security/threats",
  offenders: "/security/offenders",
  blockOffender: "/security/offenders/block",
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

export const MOCK_SECURITY_METRICS = Object.freeze({
  systemStatus: {
    value: "Operational",
    state: "healthy",
    uptimePct: 99.98,
  },
  firewallStatus: {
    value: "Active",
    state: "healthy",
    efficacyPct: 99.6,
  },
  activeAlerts: 8,
  failedLogins1h: 128,
  rateLimited1h: 610,
  errorRate5xx: 2.4,
});

export const MOCK_SECURITY_BASELINES = Object.freeze({
  systemUptimePct: 99.97,
  firewallEfficacyPct: 99.2,
  activeAlerts: 4,
  failedLogins1h: 54,
  rateLimited1h: 245,
  errorRate5xx: 0.7,
});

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

/**
 * Computes a weighted 0-100 attack health score from the six KPI signals.
 * Lower-scoring signals (and critical category states) drag the overall score down.
 */
export function computeOverallAttackHealth(
  metrics,
  thresholds = SECURITY_THRESHOLDS
) {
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

  const crossed = KPI_KEYS.filter((key) => kpiStatus[key] !== "healthy").map(
    (key) => ({ key, status: kpiStatus[key] })
  );

  return { score, status, kpiStatus, crossed };
}

function wait(ms = MOCK_LATENCY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runRemoteOrMock(remoteCall, mockCall) {
  if (!liveApiEnabled) return mockCall();
  try {
    const result = await remoteCall();
    return result ?? mockCall();
  } catch (error) {
    console.warn(
      "[securityService] Live security API unavailable; using mock data.",
      error
    );
    return mockCall();
  }
}

const isoMinutesAgo = (minutes) =>
  new Date(Date.now() - minutes * 60_000).toISOString();
const isoSecondsAgo = (seconds) =>
  new Date(Date.now() - seconds * 1000).toISOString();

function createMockOverview() {
  return {
    metrics: {
      ...MOCK_SECURITY_METRICS,
      systemStatus: { ...MOCK_SECURITY_METRICS.systemStatus },
      firewallStatus: { ...MOCK_SECURITY_METRICS.firewallStatus },
    },
    baselines: { ...MOCK_SECURITY_BASELINES },
    thresholds: SECURITY_THRESHOLDS,
    alertBreakdown: { waf: 5, webhook: 3, total: 8 },
    webhookAlertSummary: {
      total: 3,
      critical: 1,
      elevated: 2,
      channels: ["telegram", "webhook"],
      lastReceivedAt: isoMinutesAgo(4),
    },
    generatedAt: new Date().toISOString(),
  };
}

function normalizeTimeframe(timeframe) {
  return SECURITY_TIMEFRAMES.some((item) => item.id === timeframe)
    ? timeframe
    : "1h";
}

const TIMEFRAME_CONFIG = {
  "15m": {
    points: 15,
    stepMs: 60_000,
    normalBase: 64,
    normalSpread: 16,
    attackBase: 5,
    attackSpread: 3.5,
    labelType: "time",
  },
  "1h": {
    points: 12,
    stepMs: 5 * 60_000,
    normalBase: 318,
    normalSpread: 72,
    attackBase: 19,
    attackSpread: 11,
    labelType: "time",
  },
  "24h": {
    points: 24,
    stepMs: 60 * 60_000,
    normalBase: 1260,
    normalSpread: 260,
    attackBase: 58,
    attackSpread: 34,
    labelType: "time",
  },
  "7d": {
    points: 7,
    stepMs: 24 * 60 * 60_000,
    normalBase: 15400,
    normalSpread: 3100,
    attackBase: 720,
    attackSpread: 360,
    labelType: "day",
  },
};

function formatTimelineLabel(date, labelType) {
  if (labelType === "day") {
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function createMockTimeline(rawTimeframe) {
  const timeframe = normalizeTimeframe(rawTimeframe);
  const config = TIMEFRAME_CONFIG[timeframe];
  const now = Date.now();
  const points = [];
  const spikeIndex = Math.floor(config.points * 0.62);
  const seed = timeframe.charCodeAt(0);

  for (let index = 0; index < config.points; index += 1) {
    const date = new Date(now - (config.points - 1 - index) * config.stepMs);
    const wave = Math.sin((index + 1) * 0.85 + seed);
    const wave2 = Math.cos((index + 2) * 0.47 + timeframe.length);
    const spikeFactor =
      index === spikeIndex ? 1.85 : index === spikeIndex + 1 ? 1.4 : 1;

    const normal = Math.max(
      1,
      Math.round(
        config.normalBase +
          wave * config.normalSpread +
          wave2 * config.normalSpread * 0.35 +
          config.normalBase * 0.06 * Math.sin(index * 0.5)
      )
    );
    const blocked = Math.max(
      1,
      Math.round(
        (config.attackBase +
          Math.abs(wave2) * config.attackSpread +
          Math.abs(wave) * config.attackSpread * 0.45) *
          spikeFactor
      )
    );
    const unauthorized = Math.round(
      blocked * (0.44 + 0.08 * Math.sin(index * 1.3))
    );
    const forbidden = Math.round(
      blocked * (0.28 + 0.05 * Math.cos(index * 0.7))
    );
    const rateLimited = Math.max(0, blocked - unauthorized - forbidden);

    points.push({
      timestamp: date.toISOString(),
      label: formatTimelineLabel(date, config.labelType),
      normal,
      blocked,
      unauthorized,
      forbidden,
      rateLimited,
    });
  }

  const totals = points.reduce(
    (accumulator, point) => ({
      normal: accumulator.normal + point.normal,
      blocked: accumulator.blocked + point.blocked,
    }),
    { normal: 0, blocked: 0 }
  );

  return { timeframe, points, totals };
}

function createMockThreats(limit = 12) {
  const threats = [
    {
      id: "thr-001",
      timestamp: isoSecondsAgo(9),
      ip: "203.0.113.42",
      country: "SG",
      method: "POST",
      endpoint: "/api/login",
      attackType: "Credential stuffing",
      severity: "critical",
      action: "Blocked",
      statusCode: 403,
    },
    {
      id: "thr-002",
      timestamp: isoSecondsAgo(24),
      ip: "198.51.100.77",
      country: "NL",
      method: "POST",
      endpoint: "/api/login",
      attackType: "Brute-force login",
      severity: "high",
      action: "Rate-limited",
      statusCode: 429,
    },
    {
      id: "thr-003",
      timestamp: isoSecondsAgo(41),
      ip: "192.0.2.19",
      country: "DE",
      method: "GET",
      endpoint: "/api/documents/download",
      attackType: "Path traversal",
      severity: "critical",
      action: "Blocked",
      statusCode: 403,
    },
    {
      id: "thr-004",
      timestamp: isoSecondsAgo(58),
      ip: "203.0.113.88",
      country: "US",
      method: "GET",
      endpoint: "/api/company-summary",
      attackType: "Rate limit exceeded",
      severity: "medium",
      action: "Throttled",
      statusCode: 429,
    },
    {
      id: "thr-005",
      timestamp: isoMinutesAgo(1.5),
      ip: "198.51.100.23",
      country: "RO",
      method: "GET",
      endpoint: "/api/super-admin/users",
      attackType: "Forbidden admin probe",
      severity: "high",
      action: "Blocked",
      statusCode: 403,
    },
    {
      id: "thr-006",
      timestamp: isoMinutesAgo(2.2),
      ip: "192.0.2.144",
      country: "GB",
      method: "POST",
      endpoint: "/api/weekly-plans",
      attackType: "Stored XSS payload",
      severity: "high",
      action: "Challenged",
      statusCode: 403,
    },
    {
      id: "thr-007",
      timestamp: isoMinutesAgo(3.4),
      ip: "203.0.113.201",
      country: "BR",
      method: "GET",
      endpoint: "/api/public/stats",
      attackType: "Automated bot sweep",
      severity: "low",
      action: "Throttled",
      statusCode: 429,
    },
    {
      id: "thr-008",
      timestamp: isoMinutesAgo(4.8),
      ip: "198.51.100.61",
      country: "CN",
      method: "GET",
      endpoint: "/api/auth/me",
      attackType: "Suspicious token reuse",
      severity: "high",
      action: "Blocked",
      statusCode: 401,
    },
    {
      id: "thr-009",
      timestamp: isoMinutesAgo(6.1),
      ip: "192.0.2.77",
      country: "RU",
      method: "POST",
      endpoint: "/api/doc-requirements",
      attackType: "Malformed JWT",
      severity: "medium",
      action: "Blocked",
      statusCode: 401,
    },
    {
      id: "thr-010",
      timestamp: isoMinutesAgo(7.6),
      ip: "203.0.113.9",
      country: "IN",
      method: "GET",
      endpoint: "/.env",
      attackType: "Directory enumeration",
      severity: "high",
      action: "Blocked",
      statusCode: 403,
    },
    {
      id: "thr-011",
      timestamp: isoMinutesAgo(9.3),
      ip: "198.51.100.150",
      country: "VN",
      method: "POST",
      endpoint: "/api/flowcharts/generate",
      attackType: "Prompt injection probe",
      severity: "medium",
      action: "Challenged",
      statusCode: 400,
    },
    {
      id: "thr-012",
      timestamp: isoMinutesAgo(11.5),
      ip: "192.0.2.210",
      country: "FR",
      method: "POST",
      endpoint: "/api/integrations/webhook",
      attackType: "SSRF probe",
      severity: "critical",
      action: "Logged",
      statusCode: 403,
    },
  ];

  return threats.slice(0, limit);
}

function createMockOffenders() {
  return [
    {
      ip: "203.0.113.42",
      hits: 1284,
      status: "blocked",
      country: "Singapore",
      countryCode: "SG",
      asn: "AS14061 DigitalOcean",
      firstSeen: isoMinutesAgo(372),
      lastSeen: isoSecondsAgo(9),
      blockedCount: 1218,
      topEndpoint: "/api/login",
      attackTypes: ["Credential stuffing", "SQL injection"],
      userAgent: "python-requests/2.31.0",
      reputationScore: 8,
      notes:
        "Repeated credential stuffing bursts against /api/login. Edge WAF has kept this source blocked for the last 6 hours.",
    },
    {
      ip: "198.51.100.77",
      hits: 864,
      status: "watchlist",
      country: "Netherlands",
      countryCode: "NL",
      asn: "AS60068 Datacamp",
      firstSeen: isoMinutesAgo(245),
      lastSeen: isoSecondsAgo(24),
      blockedCount: 512,
      topEndpoint: "/api/login",
      attackTypes: ["Brute-force login", "Credential spraying"],
      userAgent: "Go-http-client/2.0",
      reputationScore: 19,
      notes:
        "Rotating usernames and low-rate password guesses. Currently on the watchlist with rate-limit enforcement active.",
    },
    {
      ip: "192.0.2.19",
      hits: 612,
      status: "blocked",
      country: "Germany",
      countryCode: "DE",
      asn: "AS24940 Hetzner",
      firstSeen: isoMinutesAgo(188),
      lastSeen: isoSecondsAgo(41),
      blockedCount: 590,
      topEndpoint: "/api/documents/download",
      attackTypes: ["Path traversal", "Directory enumeration"],
      userAgent: "curl/8.4.0",
      reputationScore: 12,
      notes:
        "Attempted encoded directory traversal against document download routes. Blocked at the WAF layer.",
    },
    {
      ip: "203.0.113.88",
      hits: 438,
      status: "rate-limited",
      country: "United States",
      countryCode: "US",
      asn: "AS16509 Amazon",
      firstSeen: isoMinutesAgo(94),
      lastSeen: isoSecondsAgo(58),
      blockedCount: 289,
      topEndpoint: "/api/company-summary",
      attackTypes: ["Rate limit exceeded", "Endpoint scraping"],
      userAgent: "Mozilla/5.0 (compatible; Scraper/1.0)",
      reputationScore: 34,
      notes:
        "High-volume scraping of summary endpoints. Currently held behind a 429 rate limit.",
    },
    {
      ip: "198.51.100.23",
      hits: 301,
      status: "watchlist",
      country: "Romania",
      countryCode: "RO",
      asn: "AS9009 M247",
      firstSeen: isoMinutesAgo(130),
      lastSeen: isoMinutesAgo(1.5),
      blockedCount: 214,
      topEndpoint: "/api/super-admin/users",
      attackTypes: ["Forbidden admin probe", "Privilege escalation attempt"],
      userAgent: "Mozilla/5.0 (X11; Linux x86_64)",
      reputationScore: 22,
      notes:
        "Probing admin-only endpoints without authorization. Kept on watchlist for follow-up temporary blocking.",
    },
    {
      ip: "192.0.2.144",
      hits: 187,
      status: "monitoring",
      country: "United Kingdom",
      countryCode: "GB",
      asn: "AS14061 DigitalOcean",
      firstSeen: isoMinutesAgo(62),
      lastSeen: isoMinutesAgo(2.2),
      blockedCount: 92,
      topEndpoint: "/api/weekly-plans",
      attackTypes: ["Stored XSS payload", "Input fuzzing"],
      userAgent: "PostmanRuntime/7.39.0",
      reputationScore: 41,
      notes:
        "Suspicious payloads challenged at the edge. Monitoring for repeat attempts before applying a block.",
    },
  ];
}

function createMockAuditLog() {
  return [
    {
      id: "aud-001",
      timestamp: isoMinutesAgo(8),
      actor: {
        name: "Sokha Nhem",
        role: "super_admin",
        email: "sokha@checkinme.co",
      },
      category: "staff",
      action: "Role changed",
      details:
        "Changed dara.kim@checkinme.co from member to admin in the Workspace team.",
      ip: "203.0.113.10",
    },
    {
      id: "aud-002",
      timestamp: isoMinutesAgo(26),
      actor: {
        name: "Maya Chen",
        role: "security_admin",
        email: "maya@checkinme.co",
      },
      category: "settings",
      action: "2FA policy updated",
      details:
        "Enabled mandatory two-factor authentication for all admin and super-admin accounts.",
      ip: "203.0.113.18",
    },
    {
      id: "aud-003",
      timestamp: isoMinutesAgo(64),
      actor: {
        name: "Sokha Nhem",
        role: "super_admin",
        email: "sokha@checkinme.co",
      },
      category: "webhook",
      action: "Webhook secret rotated",
      details:
        "Rotated the Telegram security alert webhook signing secret and re-validated delivery.",
      ip: "203.0.113.10",
    },
    {
      id: "aud-004",
      timestamp: isoMinutesAgo(122),
      actor: {
        name: "Maya Chen",
        role: "security_admin",
        email: "maya@checkinme.co",
      },
      category: "config",
      action: "Rate limit updated",
      details:
        "Reduced login rate limit from 5 attempts to 3 attempts per 15 minutes per IP.",
      ip: "203.0.113.18",
    },
    {
      id: "aud-005",
      timestamp: isoMinutesAgo(181),
      actor: {
        name: "Dara Kim",
        role: "admin",
        email: "dara@checkinme.co",
      },
      category: "staff",
      action: "Staff account deactivated",
      details:
        "Deactivated vanna.lee@checkinme.co and revoked all active sessions.",
      ip: "203.0.113.24",
    },
    {
      id: "aud-006",
      timestamp: isoMinutesAgo(304),
      actor: {
        name: "System Automation",
        role: "system",
        email: "security-bot@checkinme.co",
      },
      category: "webhook",
      action: "Alert route updated",
      details:
        "Routed critical attack alerts to Telegram and the on-call webhook endpoint.",
      ip: "127.0.0.1",
    },
    {
      id: "aud-007",
      timestamp: isoMinutesAgo(428),
      actor: {
        name: "Dara Kim",
        role: "admin",
        email: "dara@checkinme.co",
      },
      category: "settings",
      action: "Session policy updated",
      details:
        "Changed idle session timeout from 60 minutes to 30 minutes for workspace admins.",
      ip: "203.0.113.24",
    },
    {
      id: "aud-008",
      timestamp: isoMinutesAgo(1460),
      actor: {
        name: "Sokha Nhem",
        role: "super_admin",
        email: "sokha@checkinme.co",
      },
      category: "staff",
      action: "Role permissions granted",
      details:
        "Granted security_admin permissions to maya.chen@checkinme.co.",
      ip: "203.0.113.10",
    },
  ];
}

export async function fetchSecurityOverview() {
  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.overview);
      const data = response.data;
      return {
        ...data,
        thresholds: data?.thresholds ?? SECURITY_THRESHOLDS,
        generatedAt: data?.generatedAt ?? new Date().toISOString(),
      };
    },
    async () => {
      await wait();
      return createMockOverview();
    }
  );
}

export async function fetchAttackTimeline(rawTimeframe = "1h") {
  const timeframe = normalizeTimeframe(rawTimeframe);
  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.timeline, {
        params: { timeframe },
      });
      return response.data;
    },
    async () => {
      await wait(180);
      return createMockTimeline(timeframe);
    }
  );
}

export async function fetchThreatFeed(limit = 12) {
  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.threats, {
        params: { limit },
      });
      return response.data?.threats ?? response.data ?? [];
    },
    async () => {
      await wait(180);
      return createMockThreats(limit);
    }
  );
}

export async function fetchTopOffenders(limit = 6) {
  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.offenders, {
        params: { limit },
      });
      return response.data?.offenders ?? response.data ?? [];
    },
    async () => {
      await wait(180);
      return createMockOffenders().slice(0, limit);
    }
  );
}

export async function fetchAdminAuditLog(limit = 12) {
  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.auditLog, {
        params: { limit },
      });
      return response.data?.logs ?? response.data ?? [];
    },
    async () => {
      await wait(180);
      return createMockAuditLog().slice(0, limit);
    }
  );
}

// Webhook alert summary hook for future backend integration.
export async function fetchWebhookAlertSummaries(limit = 10) {
  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.webhookAlerts, {
        params: { limit },
      });
      return response.data?.summaries ?? response.data ?? [];
    },
    async () => {
      await wait(180);
      const overview = createMockOverview();
      return [
        {
          id: "wh-001",
          receivedAt: overview.webhookAlertSummary.lastReceivedAt,
          severity: "critical",
          title: "Credential stuffing spike on /api/login",
          source: "edge-waf",
        },
        {
          id: "wh-002",
          receivedAt: isoMinutesAgo(11),
          severity: "elevated",
          title: "5xx error rate crossed 2% for 5 minutes",
          source: "uptime-monitor",
        },
        {
          id: "wh-003",
          receivedAt: isoMinutesAgo(27),
          severity: "elevated",
          title: "Admin endpoint probing from 198.51.100.23",
          source: "edge-waf",
        },
      ];
    }
  );
}

export async function fetchSecurityDashboard({ timeframe = "1h" } = {}) {
  const [overview, timeline, threats, offenders, auditLog] = await Promise.all([
    fetchSecurityOverview(),
    fetchAttackTimeline(timeframe),
    fetchThreatFeed(),
    fetchTopOffenders(),
    fetchAdminAuditLog(),
  ]);

  return {
    overview,
    timeline,
    threats,
    offenders,
    auditLog,
    fetchedAt: new Date().toISOString(),
  };
}

export async function temporaryBlockIp({ ip, minutes = 60 } = {}) {
  if (!ip) throw new Error("An IP address is required to create a temporary block.");

  return runRemoteOrMock(
    async () => {
      const response = await apiClient.post(SECURITY_ENDPOINTS.blockOffender, {
        ip,
        duration_minutes: minutes,
      });
      return response.data;
    },
    async () => {
      await wait(350);
      return {
        ip,
        blocked: true,
        durationMinutes: minutes,
        until: new Date(Date.now() + minutes * 60_000).toISOString(),
        message: `${ip} temporarily blocked for ${minutes} minutes.`,
      };
    }
  );
}

export async function inspectIp(ip) {
  if (!ip) throw new Error("An IP address is required for inspection.");

  return runRemoteOrMock(
    async () => {
      const response = await apiClient.get(SECURITY_ENDPOINTS.inspectOffender(ip));
      return response.data;
    },
    async () => {
      await wait(180);
      const offender = createMockOffenders().find((item) => item.ip === ip);
      if (!offender) return null;
      return {
        ...offender,
        recentEvents: createMockThreats(12)
          .filter((event) => event.ip === ip)
          .slice(0, 5),
      };
    }
  );
}
