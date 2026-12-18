import React, { useState } from 'react'
import IssueCard from './IssueCard'
import { EmptyResults } from './StateViews'

export default function ResultsView({ analysisResult, onFollowUp, isFollowUpLoading }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [followUpText, setFollowUpText] = useState('')

  const handleFollowUpSubmit = (e) => {
    e.preventDefault()
    if (!followUpText.trim()) return
    onFollowUp(followUpText)
    setFollowUpText('')
  }

  // Parse issues or text from analysisResult
  let summary = analysisResult?.summary || analysisResult?.answer || analysisResult?.message || ''
  let issues = []

  if (Array.isArray(analysisResult?.issues)) {
    issues = analysisResult.issues
  } else if (Array.isArray(analysisResult?.data?.issues)) {
    issues = analysisResult.data.issues
  } else if (typeof analysisResult === 'string') {
    summary = analysisResult
  }

  const filteredIssues = issues.filter((issue) => {
    const matchesSearch =
      !searchQuery ||
      (issue.title && issue.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (issue.description && issue.description.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesSeverity =
      severityFilter === 'all' || (issue.severity && issue.severity.toLowerCase() === severityFilter)

    return matchesSearch && matchesSeverity
  })

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24 px-4 pt-6">
      {/* Summary Card */}
      {summary && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-6 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2463EB] dark:text-indigo-400 uppercase tracking-wider">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Analysis Summary
          </div>
          <p className="text-sm text-[#172033] dark:text-slate-100 leading-relaxed whitespace-pre-wrap">{summary}</p>
        </div>
      )}

      {/* Filters & Search Bar */}
      {issues.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-[#E5E7EB] dark:border-slate-800 shadow-sm">
          <div className="relative flex-1">
            <svg className="w-4 h-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search detected issues..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F7F9FC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-lg text-[#172033] dark:text-slate-200 placeholder-[#64748B] dark:placeholder:text-slate-500 outline-none focus:border-[#2463EB] dark:focus:border-indigo-400"
            />
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {['all', 'critical', 'high', 'medium', 'low'].map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-[#2463EB] text-white shadow-sm'
                    : 'bg-[#F7F9FC] dark:bg-slate-800 text-[#64748B] dark:text-slate-300 hover:text-[#172033] dark:hover:text-slate-100 border border-[#E5E7EB] dark:border-slate-700'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Issues List or Empty State */}
      {issues.length === 0 && !summary ? (
        <EmptyResults />
      ) : issues.length > 0 && filteredIssues.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-8 text-center text-xs text-[#64748B] dark:text-slate-400">
          No issues match your current search or severity filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredIssues.map((issue, idx) => (
            <IssueCard key={idx} issue={issue} />
          ))}
        </div>
      )}

      {/* Follow-up Chat Input */}
      <div className="fixed bottom-0 left-0 right-0 lg:left-64 p-4 bg-gradient-to-t from-[#F7F9FC] dark:from-slate-950 via-[#F7F9FC]/90 dark:via-slate-950/90 to-transparent flex justify-center z-10">
        <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl p-3 shadow-lg border border-[#E5E7EB] dark:border-slate-800 focus-within:border-[#2463EB] dark:focus-within:border-indigo-400 transition-all">
          <form onSubmit={handleFollowUpSubmit} className="flex items-center gap-3">
            <input
              type="text"
              value={followUpText}
              onChange={(e) => setFollowUpText(e.target.value)}
              placeholder="Ask a follow-up about this analysis..."
              className="flex-1 bg-transparent border-none outline-none text-[#172033] dark:text-slate-100 placeholder-[#64748B] dark:placeholder:text-slate-500 text-sm"
              disabled={isFollowUpLoading}
            />
            <button
              type="submit"
              disabled={isFollowUpLoading || !followUpText.trim()}
              className="p-2 bg-[#2463EB] text-white hover:bg-[#1d4ed8] disabled:opacity-50 rounded-full transition-colors flex items-center justify-center shadow-sm"
              title="Send follow-up"
            >
              {isFollowUpLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} style={{ transform: 'rotate(45deg)' }} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
