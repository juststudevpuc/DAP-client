import React, { useState } from 'react'

const SEVERITY_COLORS = {
  critical: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
  high: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
  medium: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  low: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
}

const SEVERITY_DOTS = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-500',
  low: 'bg-blue-500',
}

export default function IssueCard({ issue }) {
  const [isOpen, setIsOpen] = useState(true)
  const [copied, setCopied] = useState(false)

  const severity = (issue.severity || 'medium').toLowerCase()
  const badgeClass = SEVERITY_COLORS[severity] || SEVERITY_COLORS.medium
  const dotClass = SEVERITY_DOTS[severity] || SEVERITY_DOTS.medium

  const handleCopy = (codeText) => {
    navigator.clipboard.writeText(codeText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E5E7EB] dark:border-slate-800 shadow-sm overflow-hidden transition-all">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-[#F7F9FC]/50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 uppercase tracking-wider ${badgeClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`}></span>
            {severity}
          </span>
          <h4 className="text-sm font-semibold text-[#172033] dark:text-slate-100">{issue.title || 'Untitled Issue'}</h4>
        </div>
        <div className="flex items-center gap-2">
          {issue.affected_files && issue.affected_files.length > 0 && (
            <span className="text-xs text-[#64748B] dark:text-slate-400 hidden sm:inline">
              {issue.affected_files.length} file{issue.affected_files.length > 1 ? 's' : ''}
            </span>
          )}
          <svg className={`w-4 h-4 text-[#64748B] dark:text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-[#E5E7EB] dark:border-slate-800 space-y-3 text-sm">
          {issue.description && (
            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider block mb-1">Description</span>
              <p className="text-[#172033] dark:text-slate-100 text-xs leading-relaxed">{issue.description}</p>
            </div>
          )}

          {issue.affected_files && issue.affected_files.length > 0 && (
            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider block mb-1">Affected Files</span>
              <div className="space-y-1">
                {issue.affected_files.map((file, idx) => (
                  <div key={idx} className="font-mono text-xs bg-[#F7F9FC] dark:bg-slate-800 text-[#2463EB] dark:text-indigo-400 px-2.5 py-1 rounded border border-[#E5E7EB] dark:border-slate-700 inline-block mr-2">
                    {typeof file === 'string' ? file : file.path || file.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {issue.root_cause && (
            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider block mb-1">Root Cause</span>
              <p className="text-[#172033] dark:text-slate-100 text-xs leading-relaxed bg-amber-50/50 p-2.5 rounded-lg border border-amber-200/60 dark:bg-amber-500/10 dark:border-amber-500/30">{issue.root_cause}</p>
            </div>
          )}

          {issue.recommended_solution && (
            <div>
              <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider block mb-1">Recommended Solution</span>
              <p className="text-[#172033] dark:text-slate-100 text-xs leading-relaxed bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-200/60 dark:bg-emerald-500/10 dark:border-emerald-500/30">{issue.recommended_solution}</p>
            </div>
          )}

          {issue.code_snippet && (
            <div className="relative mt-2">
              <div className="flex items-center justify-between bg-[#172033] text-white px-3 py-1.5 rounded-t-lg text-xs font-mono">
                <span>Code Fix</span>
                <button
                  onClick={() => handleCopy(issue.code_snippet)}
                  className="px-2 py-0.5 bg-white/10 hover:bg-white/20 rounded text-[11px] transition-colors"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <pre className="bg-[#0f172a] text-slate-200 p-3 rounded-b-lg font-mono text-xs overflow-x-auto">
                <code>{issue.code_snippet}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
