import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ApiKeySettings from '../components/ApiKeySettings'
import useGeminiKey from '../hooks/useGeminiKey'
import useAuthStore from '../store/useAuthStore'
import { analyze, followUp, getSession, listHistory } from '../services/aiAnalyzeApi'

/* ---------------- constants ---------------- */

const MODES = [
  { id: 'discuss', label: 'Discuss', hint: 'Ask about CheckinMe, share concerns, or clarify ideas' },
  { id: 'analyze_required', label: 'Analyze Requirement', hint: 'Review a requirement against verified CheckinMe knowledge' },
  { id: 'generate_requirement', label: 'IT Requirement', hint: 'Turn the discussion into a developer-ready requirement' },
]

const MODE_IDS = new Set(MODES.map((m) => m.id))

const SUGGESTIONS = [
  { label: 'How does the weekly action plan work?', mode: 'discuss', text: 'How does the weekly action plan work?' },
  { label: 'I want to add leave management', mode: 'discuss', text: 'I want to add leave management' },
  {
    label: 'Create an IT requirement for attendance reports',
    mode: 'generate_requirement',
    text: 'Create an IT requirement for improving attendance reports',
  },
]

const SEVERITY = {
  critical: { label: 'Critical', badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30', dot: 'bg-red-500' },
  high: { label: 'High', badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30', dot: 'bg-orange-500' },
  medium: { label: 'Medium', badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30', dot: 'bg-amber-500' },
  low: { label: 'Low', badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30', dot: 'bg-blue-500' },
  info: { label: 'Info', badge: 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', dot: 'bg-slate-400' },
}

const PRIORITY_BADGE = {
  critical: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
  high: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
  medium: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  low: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
}

const PATHS = {
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 6h16M4 12h16M4 18h10',
  clip: 'M21 12.5l-8.5 8.5a5 5 0 01-7-7L14 5.5a3.5 3.5 0 015 5L10.5 19a2 2 0 01-3-3L15 8.5',
  up: 'M12 19V5m0 0l-6 6m6-6l6 6',
  search: 'M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z',
  chevron: 'M6 9l6 6 6-6',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  file: 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5',
  check: 'M5 13l4 4L19 7',
  alert: 'M12 9v4m0 4h.01M10.3 3.9L2.4 17.5A2 2 0 004.1 20.5h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  x: 'M6 6l12 12M18 6L6 18',
  clock: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
}

function Icon({ name, className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

const formatTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const modeLabel = (id) => MODES.find((m) => m.id === id)?.label || id || ''

const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2463EB]/60'

const buildGreeting = (name) =>
  `Hi, nice to meet you, ${name}!\n\nWelcome to Solve AI. You can tell me about your concerns, problems, or new feature ideas for the CheckinMe System.\n\nI'll help you understand, clarify, and organize your requirements for your IT team.`

/* ---------------- small pieces ---------------- */

function Spinner() {
  return (
    <span className="inline-flex items-center gap-1" role="status" aria-label="Solve AI is thinking">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-[#2463EB]" style={{ animationDelay: `${i * 150}ms` }} />
      ))}
    </span>
  )
}

function CodeBlock({ code, file }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked by the browser */
    }
  }
  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#0F172A]">
      <div className="flex items-center justify-between bg-[#172033] px-3 py-2 text-xs text-slate-300">
        <span className="truncate font-mono">{file || 'Suggested snippet'}</span>
        <button type="button" onClick={copy} className={`inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-white/10 ${focusRing}`}>
          <Icon name={copied ? 'check' : 'copy'} className="h-3.5 w-3.5" />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="max-h-80 overflow-auto p-3 text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function Field({ title, children }) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">{title}</div>
      <div className="text-sm leading-relaxed text-[#172033] dark:text-slate-100">{children}</div>
    </div>
  )
}

function FileList({ files }) {
  return (
    <ul className="space-y-1">
      {files.map((f, i) => (
        <li key={`${f.path}-${i}`} className="flex items-center gap-2 rounded-lg bg-[#F7F9FC] dark:bg-slate-800/60 px-2.5 py-1.5 font-mono text-xs text-[#172033] dark:text-slate-100">
          <Icon name="file" className="h-3.5 w-3.5 shrink-0 text-[#12A7DE] dark:text-sky-400" />
          <span className="truncate">{f.path}</span>
          {f.line ? <span className="ml-auto shrink-0 text-[#64748B] dark:text-slate-400">line {String(f.line)}</span> : null}
        </li>
      ))}
    </ul>
  )
}

function IssueCard({ issue }) {
  const [open, setOpen] = useState(false)
  const sev = SEVERITY[issue.severity] || SEVERITY.info
  const files = issue.files || []
  const policyIds = issue.policyIds || []
  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-shadow hover:shadow-md">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`flex w-full items-start gap-3 rounded-2xl p-4 text-left ${focusRing}`}>
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${sev.dot}`} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-[#172033] dark:text-slate-100">{issue.title}</span>
          {!open && (issue.description || issue.rootCause) ? <span className="mt-0.5 line-clamp-2 block text-sm text-[#64748B] dark:text-slate-400">{issue.description || issue.rootCause}</span> : null}
          {policyIds.length ? (
            <span className="mt-1.5 flex flex-wrap gap-1">
              {policyIds.map((policyId) => (
                <span key={policyId} className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{policyId}</span>
              ))}
            </span>
          ) : null}
        </span>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${sev.badge}`}>{sev.label}</span>
        <Icon name="chevron" className={`mt-1 h-4 w-4 shrink-0 text-[#64748B] dark:text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="space-y-4 border-t border-[#E5E7EB] dark:border-slate-800 p-4">
          {issue.description ? <Field title="Description">{issue.description}</Field> : null}
          {files.length ? (
            <Field title="Affected areas">
              <FileList files={files} />
            </Field>
          ) : null}
          {issue.rootCause ? <Field title="Why it matters">{issue.rootCause}</Field> : null}
          {issue.solution ? <Field title="Recommended solution">{issue.solution}</Field> : null}
          {issue.code ? <CodeBlock code={issue.code} file={files[0]?.path} /> : null}
        </div>
      ) : null}
    </div>
  )
}

function ResultView({ report }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const issues = useMemo(() => report.issues || [], [report.issues])
  const prompt = report.prompt || null
  const requirement = report.requirement || null
  const text = report.text || ''
  const observations = report.observations || []
  const nextActions = report.nextActions || []
  const knowledgeIds = report.knowledgeIds || []

  const counts = useMemo(() => {
    const c = { all: issues.length }
    issues.forEach((i) => {
      c[i.severity] = (c[i.severity] || 0) + 1
    })
    return c
  }, [issues])

  const visible = issues.filter((i) => {
    if (filter !== 'all' && i.severity !== filter) return false
    const q = query.trim().toLowerCase()
    const files = (i.files || []).map((f) => f.path).join(' ')
    return !q || `${i.title} ${i.description} ${i.rootCause} ${files}`.toLowerCase().includes(q)
  })

  const allFiles = useMemo(() => {
    const map = new Map()
    issues.forEach((i) => (i.files || []).forEach((f) => map.set(f.path, [...(map.get(f.path) || []), i.title])))
    return [...map.entries()]
  }, [issues])

  const renderItems = (title, items) =>
    Array.isArray(items) && items.length ? (
      <Field title={title}>
        <ul className="list-disc space-y-1 pl-5">
          {items.map((item, index) => (
            <li key={`${title}-${index}`}>{item}</li>
          ))}
        </ul>
      </Field>
    ) : null

  return (
    <div className="space-y-4">
      {report.summary ? (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#172033] dark:text-slate-100">
            <Icon name="spark" className="h-4 w-4 text-[#5146E5] dark:text-indigo-400" /> Summary
          </h3>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#172033] dark:text-slate-100">{report.summary}</p>
          {knowledgeIds.length ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#64748B] dark:text-slate-400">Verified knowledge</span>
              {knowledgeIds.map((id) => (
                <span key={id} className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{id}</span>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {requirement ? (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#172033] dark:text-slate-100">
              <Icon name="spark" className="h-4 w-4 text-[#5146E5] dark:text-indigo-400" /> IT Requirement
            </h3>
            {requirement.priority ? (
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${PRIORITY_BADGE[requirement.priority] || 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                {requirement.priority} priority
              </span>
            ) : null}
          </div>
          <h4 className="text-base font-semibold text-[#172033] dark:text-slate-100">{requirement.title}</h4>
          <div className="mt-4 space-y-4">
            {requirement.background ? <Field title="Background">{requirement.background}</Field> : null}
            {requirement.objective ? <Field title="Objective">{requirement.objective}</Field> : null}
            {renderItems('Scope', requirement.scope)}
            {renderItems('Functional requirements', requirement.functionalRequirements)}
            {renderItems('Non-functional requirements', requirement.nonFunctionalRequirements)}
            {renderItems('Acceptance criteria', requirement.acceptanceCriteria)}
            {renderItems('Assumptions', requirement.assumptions)}
            {renderItems('Open questions', requirement.openQuestions)}
            {requirement.knowledgeIds?.length ? (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E5E7EB] dark:border-slate-800 pt-3">
                <span className="text-[11px] font-medium uppercase tracking-wide text-[#64748B] dark:text-slate-400">Knowledge used</span>
                {requirement.knowledgeIds.map((id) => (
                  <span key={id} className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{id}</span>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {prompt ? (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#172033] dark:text-slate-100">
            <Icon name="spark" className="h-4 w-4 text-[#5146E5] dark:text-indigo-400" /> Generated execution prompt
          </h3>
          <div className="space-y-3">
            {prompt.role ? <Field title="Role">{prompt.role}</Field> : null}
            {prompt.context ? <Field title="Context">{prompt.context}</Field> : null}
            {Array.isArray(prompt.policy_lock) && prompt.policy_lock.length ? (
              <Field title="Policy lock">
                <ul className="space-y-1">
                  {prompt.policy_lock.map((item, index) => (
                    <li key={`${item.policy_id}-${index}`} className="rounded-lg bg-[#F7F9FC] dark:bg-slate-800/60 px-2.5 py-1.5">
                      <span className="mr-2 font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">{item.policy_id}</span>
                      {item.rule}
                    </li>
                  ))}
                </ul>
              </Field>
            ) : null}
            {renderItems('Instructions', prompt.instructions)}
            {renderItems('Edge cases', prompt.edge_cases)}
            {renderItems('Forbidden', prompt.forbidden)}
            {renderItems('Acceptance criteria', prompt.acceptance_criteria)}
            {prompt.output_format ? <Field title="Output format">{prompt.output_format}</Field> : null}
          </div>
        </section>
      ) : null}

      {text && !requirement && (prompt || issues.length === 0) ? (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold text-[#172033] dark:text-slate-100">{prompt ? 'Rendered prompt' : 'Full analysis'}</h3>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[#172033] dark:text-slate-100">{text}</pre>
        </section>
      ) : null}

      {observations.length ? (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold text-[#172033] dark:text-slate-100">Observations</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-[#172033] dark:text-slate-100">
            {observations.map((observation, index) => (
              <li key={index}>{observation}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {nextActions.length ? (
        <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-[#172033] dark:text-slate-100">Next actions</h3>
          <ul className="space-y-2">
            {nextActions.map((action, index) => (
              <li key={`${action.label}-${index}`} className="rounded-lg border border-[#E5E7EB] dark:border-slate-800 bg-[#F7F9FC] dark:bg-slate-800/60 px-3 py-2">
                <span className="block text-sm font-medium text-[#172033] dark:text-slate-100">{action.label}</span>
                {action.followUpPrompt ? <span className="mt-0.5 block text-xs text-[#64748B] dark:text-slate-400">{action.followUpPrompt}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {issues.length === 0 && !prompt && !requirement && !text ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-800/40 p-6 text-center text-sm text-[#64748B] dark:text-slate-400">
          No issues detected.
        </div>
      ) : null}

      {issues.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'critical', 'high', 'medium', 'low', 'info'].map((s) =>
              s === 'all' || counts[s] ? (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(s)}
                  aria-pressed={filter === s}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${focusRing} ${
                    filter === s ? 'border-[#2463EB] bg-[#2463EB] text-white' : 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 text-[#64748B] dark:text-slate-400 hover:border-[#2463EB]/40'
                  }`}
                >
                  {s === 'all' ? 'All' : SEVERITY[s].label} ({counts[s] || 0})
                </button>
              ) : null,
            )}
            <label className="relative ml-auto w-full sm:w-56">
              <span className="sr-only">Search findings</span>
              <Icon name="search" className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-[#64748B] dark:text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search findings" className={`w-full rounded-full border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 pl-8 pr-3 text-sm dark:placeholder:text-slate-500 ${focusRing}`} />
            </label>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-800/40 p-6 text-center text-sm text-[#64748B] dark:text-slate-400">No findings match this filter.</div>
          ) : (
            <div className="space-y-3">{visible.map((issue) => <IssueCard key={issue.id} issue={issue} />)}</div>
          )}

          {allFiles.length ? (
            <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-[#172033] dark:text-slate-100">Affected areas ({allFiles.length})</h3>
              <ul className="space-y-2">
                {allFiles.map(([path, titles]) => (
                  <li key={path} className="rounded-lg bg-[#F7F9FC] dark:bg-slate-800/60 px-3 py-2">
                    <div className="flex items-center gap-2 font-mono text-xs text-[#172033] dark:text-slate-100">
                      <Icon name="file" className="h-3.5 w-3.5 text-[#12A7DE] dark:text-sky-400" />
                      <span className="truncate">{path}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">{titles.join(' · ')}</div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function Message({ message }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#2463EB] px-4 py-2.5 text-sm text-white shadow-sm">{message.content}</div>
      </div>
    )
  }
  const report = message.report
  const hasReport = Boolean(report) && Boolean(report.summary || report.issues?.length || report.text || report.prompt || report.requirement)
  return (
    <div className="flex gap-3">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5146E5] to-[#12A7DE] text-white">
        <Icon name="spark" className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        {hasReport ? (
          <ResultView report={report} />
        ) : (
          <div className="whitespace-pre-wrap rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm leading-relaxed text-[#172033] dark:text-slate-100 shadow-sm">
            {message.content}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- history panel ---------------- */

function HistoryPanel({ open, onClose, items, loading, error, onRetry, activeId, onSelect, onNew }) {
  if (!open) return null
  return (
    <>
      <div className="absolute inset-0 z-20 bg-slate-900/30 md:hidden" onClick={onClose} aria-hidden="true" />
      <aside className="absolute inset-y-0 left-0 z-30 flex w-72 shrink-0 flex-col border-r border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl md:static md:z-auto md:shadow-none" aria-label="Conversation history">
        <div className="flex items-center gap-2 p-3">
          <button type="button" onClick={onNew} className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2463EB] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1d52c4] ${focusRing}`}>
            <Icon name="plus" /> New conversation
          </button>
          <button type="button" onClick={onClose} aria-label="Close history" className={`rounded-lg p-2 text-[#64748B] dark:text-slate-400 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 ${focusRing}`}>
            <Icon name="x" />
          </button>
        </div>
        <div className="px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">Conversation history</div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {loading ? (
            [0, 1, 2, 3].map((i) => <div key={i} className="mx-1 h-12 animate-pulse rounded-lg bg-[#F7F9FC] dark:bg-slate-800/60" />)
          ) : error ? (
            <div className="m-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              <p>{error}</p>
              <button type="button" onClick={onRetry} className={`mt-2 rounded-md border border-red-200 bg-white dark:bg-slate-900 px-2 py-1 font-medium dark:border-rose-500/30 ${focusRing}`}>
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[#64748B] dark:text-slate-400">No conversations yet. Start one and it will appear here.</p>
          ) : (
            items.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(s.id)}
                aria-current={activeId === s.id ? 'true' : undefined}
                className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${focusRing} ${activeId === s.id ? 'bg-[#2463EB]/10 dark:bg-indigo-500/15' : 'hover:bg-[#F7F9FC] dark:hover:bg-slate-800'}`}
              >
                <span className="block truncate text-sm font-medium text-[#172033] dark:text-slate-100">{s.title}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                  <span className="truncate">{modeLabel(s.mode)}</span>
                  {s.status ? <span className="shrink-0 rounded bg-[#F7F9FC] dark:bg-slate-800/60 px-1.5 py-0.5">{s.status}</span> : null}
                </span>
                {s.createdAt ? <span className="mt-0.5 flex items-center gap-1 text-[11px] text-[#64748B] dark:text-slate-400"><Icon name="clock" className="h-3 w-3" />{formatTime(s.createdAt)}</span> : null}
              </button>
            ))
          )}
        </div>
      </aside>
    </>
  )
}

/* ---------------- composer ---------------- */

function Composer({ text, setText, onSubmit, loading, hasApiKey, hasSession, mode, setMode, files, setFiles }) {
  const areaRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [text])

  const canSend = text.trim().length > 0 && !loading && hasApiKey
  const selectClass = `max-w-[13rem] truncate rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-[#172033] dark:text-slate-100 ${focusRing}`

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (canSend) onSubmit()
      }}
      className="w-full rounded-3xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-lg shadow-slate-200/60 dark:shadow-slate-950/40 transition-colors focus-within:border-[#2463EB]/50"
    >
      <label htmlFor="solve-ai-prompt" className="sr-only">
        Message Solve AI
      </label>
      <textarea
        id="solve-ai-prompt"
        ref={areaRef}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            if (canSend) onSubmit()
          }
        }}
        placeholder={hasSession ? 'Ask a follow-up question...' : 'Talk about CheckinMe, a problem, or a new idea...'}
        className="max-h-52 w-full resize-none border-0 bg-transparent px-2 py-2 text-sm text-[#172033] dark:text-slate-100 placeholder-[#64748B] dark:placeholder:text-slate-500 outline-none"
      />

      {files.length ? (
        <div className="flex flex-wrap gap-2 px-2 pb-2">
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-[#F7F9FC] dark:bg-slate-800/60 px-2.5 py-1 text-xs text-[#172033] dark:text-slate-100">
              <Icon name="file" className="h-3 w-3" />
              <span className="max-w-[9rem] truncate">{f.name}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))} className={`rounded-full ${focusRing}`}>
                <Icon name="x" className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" multiple hidden onChange={(e) => setFiles([...files, ...Array.from(e.target.files || [])])} />
        <button type="button" onClick={() => fileRef.current?.click()} aria-label="Attach files" className={`rounded-full p-2 text-[#64748B] dark:text-slate-400 transition-colors hover:bg-[#F7F9FC] dark:hover:bg-slate-800 hover:text-[#172033] dark:hover:text-slate-100 ${focusRing}`}>
          <Icon name="clip" className="h-5 w-5" />
        </button>

        <label className="sr-only" htmlFor="solve-ai-mode">Capability</label>
        <select id="solve-ai-mode" value={mode} onChange={(e) => setMode(e.target.value)} className={selectClass}>
          {MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>

        <button type="submit" disabled={!canSend} aria-label={hasSession ? 'Send follow-up' : 'Send message'} className={`ml-auto inline-flex items-center gap-2 rounded-full bg-[#2463EB] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1d52c4] disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}>
          {loading ? <Spinner /> : <Icon name="up" />}
          <span className="hidden sm:inline">{hasSession ? 'Send' : 'Ask Solve AI'}</span>
        </button>
      </div>
    </form>
  )
}

/* ---------------- page ---------------- */

export default function Ai_Analyze() {
  const [panelOpen, setPanelOpen] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth >= 768))
  const { savedApiKey, hasApiKey, apiKeyDraft, setApiKeyDraft, saveApiKey, clearApiKey, apiKeyError } = useGeminiKey()
  const user = useAuthStore((state) => state.user)
  const userName = useMemo(() => {
    const raw = user?.name || user?.user_name || user?.username || user?.full_name || ''
    return typeof raw === 'string' && raw.trim() ? raw.trim() : 'there'
  }, [user])
  const greeting = useMemo(() => buildGreeting(userName), [userName])

  const [mode, setMode] = useState('discuss')

  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')

  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | error
  const [error, setError] = useState('')
  const [canRetry, setCanRetry] = useState(false)

  const lastRequest = useRef(null)
  const endRef = useRef(null)

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      setHistory(await listHistory())
      setHistoryError('')
    } catch (e) {
      setHistoryError(e.message)
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHistory()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadHistory])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, status])

  const run = useCallback(
    async (request) => {
      setStatus('loading')
      setError('')
      try {
        if (request.kind === 'followUp') {
          const res = await followUp({ sessionId: request.sessionId, text: request.text, mode: request.mode, files: request.files || [] })
          setMessages((m) => [...m, res.message])
        } else {
          const res = await analyze({ mode: request.mode, text: request.text, files: request.files || [] })
          if (res.sessionId != null) setSessionId(res.sessionId)
          setMessages((m) => [...m, res.message])
          loadHistory()
        }
        setStatus('idle')
      } catch (e) {
        setStatus('error')
        setError(e.message || 'Something went wrong.')
      }
    },
    [loadHistory],
  )

  const submit = () => {
    const value = text.trim()
    if (!value) return
    if (!hasApiKey) {
      setStatus('error')
      setError('Add your Gemini API key to run analysis')
      return
    }
    const request =
      sessionId != null
        ? { kind: 'followUp', sessionId, mode, text: value, files }
        : { kind: 'analyze', mode, text: value, files }
    lastRequest.current = request
    setCanRetry(true)
    setMessages((m) => [
      ...(m.length === 0 ? [{ role: 'assistant', content: greeting, report: null }] : m),
      { role: 'user', content: value, report: null },
    ])
    setText('')
    setFiles([])
    run(request)
  }

  const newConversation = () => {
    setSessionId(null)
    setMessages([])
    setText('')
    setFiles([])
    setMode('discuss')
    setStatus('idle')
    setError('')
    lastRequest.current = null
    setCanRetry(false)
    if (window.innerWidth < 768) setPanelOpen(false)
  }

  const openSession = async (id) => {
    if (window.innerWidth < 768) setPanelOpen(false)
    setStatus('loading')
    setError('')
    setMessages([])
    try {
      const s = await getSession(id)
      setSessionId(s.id ?? id)
      setMessages(s.messages)
      if (MODE_IDS.has(s.mode)) setMode(s.mode)
      setStatus('idle')
    } catch (e) {
      setStatus('error')
      setError(e.message)
      lastRequest.current = null
      setCanRetry(false)
    }
  }

  const loading = status === 'loading'
  const empty = messages.length === 0 && !loading && status !== 'error'

  const handleSaveApiKey = () => {
    saveApiKey()
    if (error === 'Add your Gemini API key to run analysis') {
      setStatus('idle')
      setError('')
    }
  }

  const apiKeyPanel = (
    <div className="space-y-2">
      <ApiKeySettings
        apiKeyDraft={apiKeyDraft}
        emptyLabel="No API key saved"
        error={apiKeyError}
        id="ai-analyze-api-key-settings"
        inputId="ai-analyze-gemini-api-key"
        onClear={clearApiKey}
        onDraftChange={setApiKeyDraft}
        onSave={handleSaveApiKey}
        savedApiKey={savedApiKey}
      />
      {!hasApiKey ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300" role="status">
          Add your Gemini API key to run analysis
        </p>
      ) : null}
    </div>
  )

  const composer = (
    <Composer
      text={text}
      setText={setText}
      onSubmit={submit}
      loading={loading}
      hasApiKey={hasApiKey}
      hasSession={sessionId != null}
      mode={mode}
      setMode={setMode}
      files={files}
      setFiles={setFiles}
    />
  )

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[#F7F9FC] dark:bg-slate-950 font-sans text-[#172033] dark:text-slate-100">
      <HistoryPanel open={panelOpen} onClose={() => setPanelOpen(false)} items={history} loading={historyLoading} error={historyError} onRetry={loadHistory} activeId={sessionId} onSelect={openSession} onNew={newConversation} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5">
          {!panelOpen ? (
            <button type="button" onClick={() => setPanelOpen(true)} aria-label="Open conversation history" className={`rounded-lg p-2 text-[#64748B] dark:text-slate-400 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 ${focusRing}`}>
              <Icon name="menu" className="h-5 w-5" />
            </button>
          ) : null}
          <h1 className="text-sm font-semibold">Solve AI</h1>
          <span className="hidden text-xs text-[#64748B] dark:text-slate-400 sm:inline">CheckinMe Business Assistant</span>
          {sessionId != null ? (
            <button type="button" onClick={newConversation} className={`ml-auto inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-[#172033] dark:text-slate-100 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 ${focusRing}`}>
              <Icon name="plus" className="h-3.5 w-3.5" /> New conversation
            </button>
          ) : null}
        </header>

        {empty ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-10">
            <div className="w-full max-w-3xl">
              <div className="mb-6 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5146E5] to-[#12A7DE] text-white shadow-md">
                  <Icon name="spark" className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Solve AI</h2>
                <p className="mx-auto mt-2 max-w-xl text-sm text-[#64748B] dark:text-slate-400">
                  Tell me about your concerns, problems, or new feature ideas for the CheckinMe System.
                </p>
              </div>

              <div className="mb-5 flex gap-3 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5146E5] to-[#12A7DE] text-white">
                  <Icon name="spark" className="h-4 w-4" />
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#172033] dark:text-slate-100">{greeting}</p>
              </div>

              <div className="mb-4">{apiKeyPanel}</div>
              {composer}

              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    aria-pressed={mode === m.id}
                    className={`rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${focusRing} ${mode === m.id ? 'border-[#2463EB] bg-[#2463EB]/5 dark:bg-indigo-500/15' : 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900'}`}
                  >
                    <span className="block text-sm font-medium">{m.label}</span>
                    <span className="mt-0.5 block text-xs text-[#64748B] dark:text-slate-400">{m.hint}</span>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion.label}
                    type="button"
                    onClick={() => {
                      setMode(suggestion.mode)
                      setText(suggestion.text)
                    }}
                    className={`rounded-full border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-[#64748B] dark:text-slate-400 transition-colors hover:border-[#2463EB]/40 hover:text-[#172033] dark:hover:text-slate-100 ${focusRing}`}
                  >
                    {suggestion.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="mx-auto w-full max-w-3xl space-y-6">
                {messages.map((m, i) => (
                  <Message key={i} message={m} />
                ))}

                {loading ? (
                  <div className="flex items-center gap-3 text-sm text-[#64748B] dark:text-slate-400" aria-live="polite">
                    <Spinner /> Solve AI is thinking...
                  </div>
                ) : null}

                {status === 'error' ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
                    <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="break-words">{error}</p>
                      {canRetry ? (
                        <button type="button" onClick={() => run(lastRequest.current)} className={`mt-2 rounded-lg border border-red-200 bg-white dark:bg-slate-900 px-3 py-1 font-medium dark:border-rose-500/30 ${focusRing}`}>
                          Retry
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                <div ref={endRef} />
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] dark:border-slate-800 bg-[#F7F9FC] dark:bg-slate-950 px-4 py-3">
              <div className="mx-auto w-full max-w-3xl space-y-3">
                {apiKeyPanel}
                {composer}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
