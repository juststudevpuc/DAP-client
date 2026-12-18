// src/services/aiAnalyzeApi.js
import * as apiModule from './api'

/**
 * ENDPOINTS: fill these in with the routes of your existing AI Analyze backend.
 * While an endpoint is null, the page shows a clear "not connected" message. It never shows fake data.
 * This file assumes src/services/api.js has a default export with axios-style get() and post().
 */
export const ENDPOINTS = {
  projects: null, // GET  -> list of projects, for example '/projects'
  history: null, // GET  -> list of past analysis sessions
  session: null, // (id) => `/your/path/${id}`   GET -> one session with its messages
  analyze: null, // POST -> start an analysis
  followUp: null, // (sessionId) => `/your/path/${sessionId}/messages`   POST -> follow-up question
}

/** Request body for a new analysis. Change the field names to match your backend. */
function analyzeBody({ projectId, mode, prompt }) {
  return { project_id: projectId, mode, prompt }
}

/** Request body for a follow-up question. Change the field names to match your backend. */
function followUpBody({ message }) {
  return { message }
}

/* ---------------- helpers ---------------- */

function client() {
  const c = apiModule.default || apiModule.api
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

const unwrap = (res) => res?.data?.data ?? res?.data ?? res
const toList = (raw) =>
  Array.isArray(raw) ? raw : raw?.data || raw?.items || raw?.projects || raw?.sessions || raw?.history || []

async function call(fn) {
  try {
    return await fn()
  } catch (e) {
    const message = e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Request failed.'
    throw new Error(message)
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

const asText = (v) => (typeof v === 'string' ? v : v ? JSON.stringify(v, null, 2) : '')

/** Turns whatever the backend returns into { summary, issues[], text }. Nothing is invented. */
export function normalizeReport(raw) {
  if (raw == null) return { summary: '', issues: [], text: '' }
  if (typeof raw === 'string') {
    const parsed = tryJson(raw)
    return parsed ? normalizeReport(parsed) : { summary: raw, issues: [], text: raw }
  }

  const src = raw.report || raw.result || raw.analysis || raw
  const issuesRaw = src.issues || src.findings || src.problems || []
  const issues = Array.isArray(issuesRaw)
    ? issuesRaw.map((it, i) => ({
        id: it.id ?? i,
        title: it.title || it.name || it.issue || `Issue ${i + 1}`,
        description: asText(it.description || it.details || it.message),
        severity: severity(it.severity || it.level || it.priority),
        files: toFiles(it.files || it.affected_files || it.affectedFiles || it.file),
        rootCause: asText(it.root_cause || it.rootCause || it.cause),
        solution: asText(it.solution || it.recommendation || it.recommended_solution),
        code: asText(it.code_fix || it.codeFix || it.suggested_fix || it.fix),
      }))
    : []

  const summaryRaw = src.summary
  const summary = typeof summaryRaw === 'string' ? summaryRaw : summaryRaw?.text || src.overview || ''
  const text = asText(src.answer || src.text || src.content || src.output || src.message)

  return { summary: summary || (issues.length ? '' : text), issues, text }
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
    const url = endpoint('analyze')
    const body = analyzeBody({ projectId, mode, prompt: text })
    let payload = body
    if (files.length) {
      payload = new FormData()
      Object.entries(body).forEach(([k, v]) => v != null && payload.append(k, v))
      files.forEach((f) => payload.append('files[]', f))
    }
    const raw = unwrap(await client().post(url, payload))
    return {
      sessionId: raw?.session_id ?? raw?.sessionId ?? raw?.session?.id ?? raw?.id ?? null,
      message: toMessage({ role: 'assistant', content: raw?.answer ?? raw?.message ?? '', report: raw?.report ?? raw?.result ?? raw?.analysis ?? (raw?.issues ? raw : null) }),
    }
  })
}

export function followUp({ sessionId, text }) {
  return call(async () => {
    const raw = unwrap(await client().post(endpoint('followUp', sessionId), followUpBody({ message: text })))
    return {
      message: toMessage({ role: 'assistant', content: raw?.answer ?? raw?.message ?? raw?.reply ?? '', report: raw?.report ?? raw?.result ?? (raw?.issues ? raw : null) }),
    }
  })
}