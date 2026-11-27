import { Workflow } from "lucide-react";

export default function FlowchartAnalyze() {
  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <section className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Workflow aria-hidden="true" className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                Flowchart Analyze
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Visual tools for exploring and understanding your workflows.
              </p>
            </div>
          </div>
          <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
            Coming soon
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
            <h2 className="text-base font-medium text-slate-800">
              Flowchart analysis is on the way
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              This page is a placeholder for now. Flowchart analysis tools will
              be added here in a future update.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
