// src/services/aiAnalyzeApi.js
import * as apiModule from './api'
import { getGeminiApiKeyHeaders } from './geminiKey'

export const ENDPOINTS = {
  projects: '/projects',
  history: '/history',
  session: (id) => `/session/${id}`,
  analyze: '/analyze',
  followUp: '/followUp',
}

const MISSING_KEY_MESSAGE = 'Add your Gemini API key to run analysis.'

const MODE_ALIASES = {
  full: 'analyze_required',
  bug: 'generate_prompt',
  analyze: 'analyze_required',
  analyze_required: 'analyze_required',
  prompt: 'generate_prompt',
  generate_prompt: 'generate_prompt',
}

function normalizeMode(mode) {
  if (!mode) return undefined
  return MODE_ALIASES[String(mode).toLowerCase()] || mode
}

/** Request body for a new analysis. */
function analyzeBody({ projectId, mode, prompt }) {
  const body = { requirement: prompt }
  if (projectId !== null && projectId !== undefined && projectId !== '') {
    body.project_id = Number(projectId)
  }
  const normalizedMode = normalizeMode(mode)
  if (normalizedMode) body.mode = normalizedMode
  return body
}

/** Request body for a follow-up question. */
function followUpBody({ sessionId, message, mode }) {
  const body = { requirement: message }
  if (sessionId !== null && sessionId !== undefined && sessionId !== '') {
    body.session_id = Number(sessionId)
  }
  const normalizedMode = normalizeMode(mode)
  if (normalizedMode) body.mode = normalizedMode
  return body
}

/* ---------------- helpers ---------------- */

function client() {
  const c = apiModule.default
  if (!c || typeof c.get !== 'function' || typeof c.post !== 'function') {
    throw new Error('src/services/api.js must export an axios-style client (default export with get and post).')
  }
  return c
}

function endpoint(name, arg) {
  const e = ENDPOINTS[name]
  if (!e) {
    throw new Error(`AI Analyze is not connected yet. Set ENDPOINTS.${name} in src/services/aiAnalyzeApi.js.`)
  }
  return typeof e === 'function' ? e(arg) : e
}

function geminiHeaders() {
  const headers = getGeminiApiKeyHeaders()
  if (!headers['X-Gemini-Api-Key']) {
    throw new Error(MISSING_KEY_MESSAGE)
  }
  return headers
}

function withFiles(body, files = []) {
  if (!Array.isArray(files) || files.length === 0) {
    return { payload: body, extraHeaders: {} }
  }
  const payload = new FormData()
  Object.entries(body).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      payload.append(key, value)
    }
  })
  files.forEach((file) => payload.append('files[]', file))
  return {
    payload,
    extraHeaders: { 'Content-Type': undefined },
  }
}

const unwrap = (res) => res?.data?.data ?? res?.data ?? res
const toList = (raw) =>
  Array.isArray(raw) ? raw : raw?.data || raw?.items || raw?.projects || raw?.sessions || raw?.history || []

async function call(fn) {
  try {
    return await fn()
  } catch (e) {
    const message = e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Request failed.'
    throw new Error(message, { cause: e })
  }
}

function tryJson(value) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text.startsWith('{') && !text.startsWith('[')) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function severity(value) {
  const s = String(value || '').toLowerCase()
  if (s.includes('crit')) return 'critical'
  if (s.includes('high') || s.includes('major')) return 'high'
  if (s.includes('med') || s.includes('moderate')) return 'medium'
  if (s.includes('low') || s.includes('minor')) return 'low'
  return 'info'
}

function toFiles(value) {
  if (!value) return []
  const list = Array.isArray(value) ? value : [value]
  return list
    .map((f) => {
      if (typeof f === 'string') return { path: f, line: null }
      return { path: f?.path || f?.file || f?.name || '', line: f?.line ?? f?.lines ?? null }
    })
    .filter((f) => f.path)
}

function toStringList(value) {
  if (!value) return []
  return (Array.isArray(value) ? value : [value]).map((v) => String(v)).filter(Boolean)
}

const asText = (v) => (typeof v === 'string' ? v : v ? JSON.stringify(v, null, 2) : '')

/** Turns whatever the backend returns into { summary, issues[], text, ... }. Nothing is invented. */
export function normalizeReport(raw) {
  if (raw == null) {
    return { status: '', summary: '', issues: [], observations: [], text: '', prompt: null, nextActions: [] }
  }
  if (typeof raw === 'string') {
    const parsed = tryJson(raw)
    return parsed
      ? normalizeReport(parsed)
      : { status: '', summary: raw, issues: [], observations: [], text: raw, prompt: null, nextActions: [] }
  }

  const src = raw.report || raw.result || raw.analysis || raw
  const issuesRaw = src.issues || src.findings || src.problems || []
  const issues = Array.isArray(issuesRaw)
    ? issuesRaw.map((it, i) => ({
        id: it.id ?? i,
        title: it.title || it.name || it.issue || `Issue ${i + 1}`,
        description: asText(it.description || it.details || it.message),
        severity: severity(it.severity || it.level || it.priority),
        policyIds: toStringList(it.policy_ids || it.policyIds || it.policies),
        files: toFiles(it.files || it.affected_files || it.affectedFiles || it.affected || it.file),
        rootCause: asText(it.root_cause || it.rootCause || it.cause),
        solution: asText(it.solution || it.recommendation || it.recommended_solution),
        code: asText(it.fix_snippet || it.code_fix || it.codeFix || it.suggested_fix || it.fix),
      }))
    : []

  const summaryRaw = src.summary
  const summary = typeof summaryRaw === 'string' ? summaryRaw : summaryRaw?.text || src.overview || ''
  const text = asText(src.answer || src.text || src.content || src.output || src.message)
  const observationsRaw = Array.isArray(src.observations) ? src.observations : []
  const observations = observationsRaw.map(asText).filter(Boolean)
  const prompt = src.prompt && typeof src.prompt === 'object' && !Array.isArray(src.prompt) ? src.prompt : null
  const nextActionsRaw = Array.isArray(src.next_actions)
    ? src.next_actions
    : Array.isArray(src.nextActions)
      ? src.nextActions
      : []
  const nextActions = nextActionsRaw
    .map((action) => ({
      label: action?.label || '',
      followUpPrompt: action?.follow_up_prompt || action?.followUpPrompt || '',
    }))
    .filter((action) => action.label)

  return {
    status: src.status || '',
    summary: summary || (issues.length ? '' : text),
    issues,
    observations,
    text,
    prompt,
    nextActions,
  }
}

function toMessage(m) {
  const role = m.role === 'user' || m.sender === 'user' ? 'user' : 'assistant'
  const raw = m.content ?? m.text ?? m.message ?? ''
  const content = typeof raw === 'string' ? raw : JSON.stringify(raw)
  const reportSource = m.report || m.result || (role === 'assistant' ? tryJson(content) : null)
  return { role, content, report: reportSource ? normalizeReport(reportSource) : null }
}

function toSession(s) {
  return {
    id: s.id ?? s.session_id,
    title: s.title || s.name || s.prompt || 'Untitled analysis',
    project: s.project_name || s.project?.name || s.project || '',
    projectId: s.project_id ?? s.project?.id ?? null,
    mode: s.mode || s.analysis_mode || '',
    status: s.status || '',
    createdAt: s.created_at || s.createdAt || null,
  }
}

function toAnalyzeResult(raw) {
  const reportRaw = raw?.report ?? raw?.result ?? raw?.analysis ?? (raw?.issues ? raw : null)
  return {
    sessionId: raw?.session_id ?? raw?.sessionId ?? raw?.session?.id ?? raw?.id ?? null,
    message: toMessage({
      role: 'assistant',
      content: raw?.answer ?? raw?.message ?? '',
      report: reportRaw,
    }),
  }
}

/* ---------------- API ---------------- */

export function listProjects() {
  return call(async () => {
    const raw = unwrap(await client().get(endpoint('projects')))
    return toList(raw).map((p) => ({ id: p.id, name: p.name || p.title || `Project ${p.id}` }))
  })
}

export function listHistory() {
  return call(async () => {
    const raw = unwrap(await client().get(endpoint('history')))
    return toList(raw).map(toSession)
  })
}

export function getSession(id) {
  return call(async () => {
    const raw = unwrap(await client().get(endpoint('session', id)))
    const messages = raw?.messages || raw?.conversation || []
    return { ...toSession(raw || {}), messages: messages.map(toMessage) }
  })
}

/** files is an optional array of File objects. They are sent as multipart form data. */
export function analyze({ projectId, mode, text, files = [] }) {
  return call(async () => {
    const headers = geminiHeaders()
    const url = endpoint('analyze')
    const body = analyzeBody({ projectId, mode, prompt: text })
    const { payload, extraHeaders } = withFiles(body, files)
    const raw = unwrap(
      await client().post(url, payload, {
        headers: { ...headers, ...extraHeaders },
      }),
    )
    return toAnalyzeResult(raw)
  })
}

export function followUp({ sessionId, text, mode, files = [] }) {
  return call(async () => {
    const headers = geminiHeaders()
    const body = followUpBody({ sessionId, message: text, mode })
    const { payload, extraHeaders } = withFiles(body, files)
    const raw = unwrap(
      await client().post(endpoint('followUp', sessionId), payload, {
        headers: { ...headers, ...extraHeaders },
      }),
    )
    return toAnalyzeResult(raw)
  })
}
