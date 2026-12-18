import React from 'react'

export function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 space-y-4">
      <div className="w-10 h-10 border-4 border-[#2463EB] border-t-transparent rounded-full animate-spin"></div>
      <p className="text-sm font-medium text-[#64748B] dark:text-slate-400">AI Agent is analyzing your project...</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 space-y-4 text-center">
      <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <div>
        <h3 className="text-base font-semibold text-[#172033] dark:text-slate-100">Analysis Failed</h3>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1 max-w-md">{message || 'An error occurred while communicating with the AI Agent.'}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-[#2463EB] text-white rounded-lg text-sm font-medium hover:bg-[#1d4ed8] transition-colors shadow-sm"
        >
          Retry Analysis
        </button>
      )}
    </div>
  )
}

export function EmptyHistory() {
  return (
    <div className="p-4 text-center text-xs text-[#64748B] dark:text-slate-400">
      No past analyses yet.
    </div>
  )
}

export function EmptyResults() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-8 text-center space-y-2 shadow-sm">
      <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#10B981] dark:text-emerald-400 flex items-center justify-center mx-auto">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h3 className="text-sm font-semibold text-[#172033] dark:text-slate-100">No issues detected</h3>
      <p className="text-xs text-[#64748B] dark:text-slate-400">Your project looks clean and well-structured according to current rules.</p>
    </div>
  )
}
