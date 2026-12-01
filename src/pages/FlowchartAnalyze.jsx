import { useRef, useState } from "react";
import {
  ArrowDown,
  Download,
  Eye,
  EyeOff,
  FileImage,
  RotateCcw,
  Sparkles,
  Workflow,
} from "lucide-react";
import { apiService } from "../services/api";

const GEMINI_API_KEY_STORAGE = "flowchart_gemini_api_key";

const INITIAL_FORM = {
  title: "Secure account recovery",
  subtitle: "Identity & Access · v1.2",
  purpose:
    "Help users regain access to their account securely without waiting for support.",
  constraints:
    "Recovery links expire after 15 minutes. Never reveal whether an email address is registered.",
  ideas:
    "Request a recovery link\nVerify the one-time code\nCreate a new password\nConfirm the account is secure",
  roles: "Portal Admin, Mobile App",
};

const THEME_STYLES = {
  blue: {
    header: "bg-blue-600",
    pill: "bg-blue-600",
  },
  teal: {
    header: "bg-teal-600",
    pill: "bg-teal-600",
  },
  indigo: {
    header: "bg-indigo-600",
    pill: "bg-indigo-600",
  },
  purple: {
    header: "bg-purple-600",
    pill: "bg-purple-600",
  },
};

const FIELD_CLASS =
  "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";
const TEXTAREA_CLASS = `${FIELD_CLASS} min-h-20 resize-y leading-5`;

function renderFormattedText(text) {
  const lines = text.split("\n");
  return lines.map((line, lineIndex) => (
    <span key={`${lineIndex}-${line}`}>
      {line.split(/(\*\*[\s\S]+?\*\*)/g).map((part, partIndex) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={`${lineIndex}-${partIndex}`}>
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
      {lineIndex < lines.length - 1 && <br />}
    </span>
  ));
}

function EditableText({ value, onSave, className = "", multiline = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelEdit = useRef(false);

  const save = () => {
    if (cancelEdit.current) {
      cancelEdit.current = false;
      return;
    }
    onSave(draft.trim() || value);
    setIsEditing(false);
  };

  if (isEditing) {
    const Input = multiline ? "textarea" : "input";
    return (
      <Input
        autoFocus
        aria-label="Edit flowchart text"
        className={`w-full rounded-md border border-indigo-300 bg-white px-2 py-1 text-sm text-slate-800 outline-none ring-2 ring-indigo-100 ${className}`}
        onBlur={save}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            cancelEdit.current = true;
            setDraft(value);
            setIsEditing(false);
          }
          if (event.key === "Enter" && (!multiline || event.ctrlKey)) {
            event.preventDefault();
            save();
          }
        }}
        rows={multiline ? 2 : undefined}
        value={draft}
      />
    );
  }

  return (
    <button
      className={`cursor-text rounded-md text-left outline-none transition hover:ring-2 hover:ring-indigo-200 focus-visible:ring-2 focus-visible:ring-indigo-300 ${className}`}
      onClick={() => {
        cancelEdit.current = false;
        setDraft(value);
        setIsEditing(true);
      }}
      title="Click to edit"
      type="button"
    >
      {renderFormattedText(value)}
    </button>
  );
}

function FlowchartLane({ lane, laneIndex, onEdit, className = "" }) {
  const theme = THEME_STYLES[lane.theme] || THEME_STYLES.blue;

  return (
    <section
      className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <header className={`${theme.header} flex items-center gap-2 px-4 py-3 text-white`}>
        <Workflow aria-hidden="true" className="h-4 w-4 shrink-0" />
        <EditableText
          className="font-semibold"
          onSave={(value) => onEdit({ laneIndex, field: "name", value })}
          value={lane.name}
        />
      </header>
      <div className="flex flex-col items-center px-4 py-5">
        {lane.steps.map((step, stepIndex) => (
          <div
            className="flex w-full flex-col items-center"
            key={`${laneIndex}-${stepIndex}`}
          >
            {step.type === "start" || step.type === "end" ? (
              <div
                className={`${theme.pill} max-w-full rounded-full px-4 py-2 text-center text-sm font-medium text-white`}
              >
                <EditableText
                  className="text-center text-white"
                  onSave={(value) =>
                    onEdit({ laneIndex, stepIndex, field: "text", value })
                  }
                  value={step.text}
                />
              </div>
            ) : step.type === "decision" ? (
              <div className="w-full rounded-xl border border-amber-400 bg-amber-50 px-3 py-3 text-center text-sm font-semibold text-amber-900">
                <EditableText
                  className="mx-auto"
                  onSave={(value) =>
                    onEdit({ laneIndex, stepIndex, field: "text", value })
                  }
                  value={step.text}
                />
              </div>
            ) : (
              <div className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-center text-sm leading-5 text-slate-700">
                <EditableText
                  className="mx-auto"
                  onSave={(value) =>
                    onEdit({ laneIndex, stepIndex, field: "text", value })
                  }
                  multiline
                  value={step.text}
                />
              </div>
            )}

            {step.type === "decision" && (
              <div className="mt-2 grid w-full grid-cols-2 gap-2">
                {step.branches.map((branch, branchIndex) => (
                  <div
                    className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-xs leading-4 text-slate-600 shadow-sm"
                    key={`${laneIndex}-${stepIndex}-branch-${branchIndex}`}
                  >
                    <EditableText
                      className="mx-auto text-xs"
                      onSave={(value) =>
                        onEdit({
                          laneIndex,
                          stepIndex,
                          branchIndex,
                          field: "branch",
                          value,
                        })
                      }
                      value={branch}
                    />
                  </div>
                ))}
              </div>
            )}

            {stepIndex < lane.steps.length - 1 && (
              <ArrowDown
                aria-hidden="true"
                className="my-2 h-4 w-4 text-slate-400"
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function AnalysisCard({ title, items, theme }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${theme}`} />
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {items.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {items.map((item, index) => (
            <li
              className="flex gap-2.5 text-sm leading-5 text-slate-600"
              key={`${index}-${item}`}
            >
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-slate-500">No items to show yet.</p>
      )}
    </section>
  );
}

function normalizeFlowchartResponse(response) {
  const source = response || {};
  const data =
    source.data &&
    (Array.isArray(source.data.pages) || Array.isArray(source.data.lanes))
      ? { ...source, ...source.data }
      : source;
  const pages =
    Array.isArray(data.pages) && data.pages.length > 0
      ? data.pages
      : [
          {
            name: data.title || "Overview",
            title: data.title,
            lanes: Array.isArray(data.lanes) ? data.lanes : [],
          },
        ];

  return {
    ...data,
    pages: pages.map((page, index) => ({
      ...page,
      name: page.name || page.title || `Page ${index + 1}`,
      lanes: Array.isArray(page.lanes) ? page.lanes : [],
    })),
  };
}

export default function FlowchartAnalyze() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [savedApiKey, setSavedApiKey] = useState(
    () => localStorage.getItem(GEMINI_API_KEY_STORAGE) || "",
  );
  const [apiKeyDraft, setApiKeyDraft] = useState(
    () => localStorage.getItem(GEMINI_API_KEY_STORAGE) || "",
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [flowchart, setFlowchart] = useState(null);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("flowchart");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const flowchartRef = useRef(null);

  const updateForm = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const saveApiKey = () => {
    const key = apiKeyDraft.trim();
    try {
      if (key) {
        localStorage.setItem(GEMINI_API_KEY_STORAGE, key);
      } else {
        localStorage.removeItem(GEMINI_API_KEY_STORAGE);
      }
      setSavedApiKey(key);
      setApiKeyDraft(key);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save the API key.",
      );
    }
  };

  const clearApiKey = () => {
    try {
      localStorage.removeItem(GEMINI_API_KEY_STORAGE);
      setSavedApiKey("");
      setApiKeyDraft("");
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to clear the API key.",
      );
    }
  };

  const updateFlowchartText = ({
    pageIndex,
    laneIndex,
    stepIndex,
    branchIndex,
    field,
    value,
  }) => {
    setFlowchart((current) => {
      if (!current) return current;
      return {
        ...current,
        pages: current.pages.map((page, currentPageIndex) => {
          if (currentPageIndex !== pageIndex) return page;
          return {
            ...page,
            lanes: page.lanes.map((lane, currentLaneIndex) => {
              if (currentLaneIndex !== laneIndex) return lane;
              if (field === "name") return { ...lane, name: value };
              return {
                ...lane,
                steps: lane.steps.map((step, currentStepIndex) => {
                  if (currentStepIndex !== stepIndex) return step;
                  if (field === "branch") {
                    return {
                      ...step,
                      branches: step.branches.map(
                        (branch, currentBranchIndex) =>
                          currentBranchIndex === branchIndex ? value : branch,
                      ),
                    };
                  }
                  return { ...step, text: value };
                }),
              };
            }),
          };
        }),
      };
    });
  };

  const generateFlowchart = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setIsGenerating(true);
    setFlowchart(null);
    setActiveTab("flowchart");
    try {
      const result = await apiService.generateFlowchart({
        title: form.title,
        subtitle: form.subtitle,
        purpose: form.purpose,
        problems: form.constraints,
        solutions: form.ideas,
        platforms: form.roles,
      });
      setFlowchart(normalizeFlowchartResponse(result));
      setActivePageIndex(0);
    } catch (error) {
      const backendMessage = error?.response?.data?.message;
      const status = error?.response?.status;
      setErrorMessage(
        typeof backendMessage === "string" && backendMessage
          ? backendMessage
          : status === 401 || status === 403
            ? `Gemini rejected the API key (HTTP ${status}). Check your saved key or use the default key.`
          : error instanceof Error
            ? error.message
            : String(error),
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadPng = async () => {
    if (!flowchart || !flowchartRef.current) {
      setErrorMessage("Generate a flowchart before downloading it.");
      return;
    }
    setErrorMessage("");
    setIsExporting(true);
    const previousTab = activeTab;
    try {
      if (previousTab !== "flowchart") {
        setActiveTab("flowchart");
        await new Promise((resolve) =>
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(resolve),
          ),
        );
      }
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(flowchartRef.current, {
        backgroundColor: "#f8fafc",
        cacheBust: true,
        pixelRatio: 2,
      });
      const link = document.createElement("a");
      const filenameParts = [
        flowchart.title,
        activePage?.name !== flowchart.title ? activePage?.name : "",
      ].filter(Boolean);
      link.download = `${filenameParts.join("-") || "system-flowchart"}`
        .trim()
        .replace(/[^\w-]+/g, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase()
        .concat(".png");
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Failed to export flowchart as PNG.", error);
      setErrorMessage("PNG export failed. Please try again.");
    } finally {
      setIsExporting(false);
      if (previousTab !== "flowchart") setActiveTab(previousTab);
    }
  };

  const resetWorkspace = () => {
    setForm(INITIAL_FORM);
    setFlowchart(null);
    setActivePageIndex(0);
    setActiveTab("flowchart");
    setErrorMessage("");
    setIsGenerating(false);
  };

  const activePage = flowchart?.pages[activePageIndex];
  const activeLanes = activePage?.lanes || [];
  const gridClass =
    activeLanes.length === 1
      ? "mx-auto grid max-w-lg grid-cols-1 gap-4"
      : activeLanes.length === 2
        ? "grid grid-cols-1 gap-4 lg:grid-cols-2"
        : activeLanes.length === 3
          ? "grid grid-cols-1 gap-4 xl:grid-cols-3"
          : "flex gap-6 overflow-x-auto pb-4";
  const addPage = () => {
    if (!flowchart) return;
    let pageNumber = flowchart.pages.length + 1;
    const existingNames = new Set(flowchart.pages.map((page) => page.name));
    while (existingNames.has(`Page ${pageNumber}`)) pageNumber += 1;
    const page = {
      name: `Page ${pageNumber}`,
      title: `Page ${pageNumber}`,
      lanes: [],
    };
    setFlowchart((current) =>
      current ? { ...current, pages: [...current.pages, page] } : current,
    );
    setActivePageIndex(flowchart.pages.length);
  };
  const deletePage = (pageIndex) => {
    setFlowchart((current) =>
      current
        ? {
            ...current,
            pages: current.pages.filter((_, index) => index !== pageIndex),
          }
        : current,
    );
    setActivePageIndex((current) =>
      current === pageIndex
        ? Math.max(0, pageIndex - 1)
        : current > pageIndex
          ? current - 1
          : current,
    );
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px]">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <Workflow aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                Flowchart Analyze
              </h1>
              <p className="text-sm text-slate-500">
                Map a feature from request to release.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            Interactive workspace
          </span>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,7fr)_minmax(0,13fr)]">
          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="text-base font-semibold text-slate-900">
                Feature brief
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Describe the workflow you want to map.
              </p>
            </div>
            <form className="space-y-4" onSubmit={generateFlowchart}>
              <details className="group rounded-lg border border-slate-200 bg-slate-50">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium text-slate-700">
                  <span>API Key Settings</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      savedApiKey
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {savedApiKey ? "Using your API key" : "Using default key"}
                  </span>
                </summary>
                <div className="space-y-3 border-t border-slate-200 px-3 py-3">
                  <label
                    className="block text-xs font-medium text-slate-600"
                    htmlFor="gemini-api-key"
                  >
                    Gemini API key
                  </label>
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <input
                        autoComplete="off"
                        className={`${FIELD_CLASS} mt-0 pr-10`}
                        id="gemini-api-key"
                        onChange={(event) => setApiKeyDraft(event.target.value)}
                        placeholder="Paste your API key"
                        type={showApiKey ? "text" : "password"}
                        value={apiKeyDraft}
                      />
                      <button
                        aria-label={showApiKey ? "Hide API key" : "Show API key"}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                        onClick={() => setShowApiKey((visible) => !visible)}
                        type="button"
                      >
                        {showApiKey ? (
                          <EyeOff aria-hidden="true" className="h-4 w-4" />
                        ) : (
                          <Eye aria-hidden="true" className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      className="text-xs text-indigo-600 underline-offset-2 hover:underline"
                      href="https://aistudio.google.com/apikey"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Get a free key from Google AI Studio
                    </a>
                    <div className="flex gap-2">
                      <button
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        onClick={clearApiKey}
                        type="button"
                      >
                        Clear
                      </button>
                      <button
                        className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                        onClick={saveApiKey}
                        type="button"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </details>

              <div>
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="feature-title"
                >
                  Feature Title
                </label>
                <input
                  className={FIELD_CLASS}
                  id="feature-title"
                  onChange={updateForm("title")}
                  placeholder="e.g. Secure account recovery"
                  required
                  value={form.title}
                />
              </div>

              <div>
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="project-subtitle"
                >
                  Project / Module Subtitle{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  className={FIELD_CLASS}
                  id="project-subtitle"
                  onChange={updateForm("subtitle")}
                  placeholder="e.g. Identity & Access"
                  value={form.subtitle}
                />
              </div>

              <div>
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="purpose"
                >
                  Purpose &amp; Goal
                </label>
                <textarea
                  className={TEXTAREA_CLASS}
                  id="purpose"
                  onChange={updateForm("purpose")}
                  placeholder="What should this feature help users accomplish?"
                  value={form.purpose}
                />
              </div>

              <div>
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="constraints"
                >
                  Problems / Constraints
                </label>
                <textarea
                  className={TEXTAREA_CLASS}
                  id="constraints"
                  onChange={updateForm("constraints")}
                  placeholder="List known limitations, risks, or rules."
                  value={form.constraints}
                />
              </div>

              <div>
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="ideas"
                >
                  Ideas / Solutions / Steps
                </label>
                <textarea
                  className={`${TEXTAREA_CLASS} min-h-28`}
                  id="ideas"
                  onChange={updateForm("ideas")}
                  placeholder={"Enter one step per line\n1. Review request\n2. Approve access"}
                  value={form.ideas}
                />
                <p className="mt-1 text-xs text-slate-400">
                  Use a new line or semicolon between steps.
                </p>
              </div>

              <div>
                <label
                  className="text-sm font-medium text-slate-700"
                  htmlFor="roles"
                >
                  Target Platforms / Roles
                </label>
                <input
                  className={FIELD_CLASS}
                  id="roles"
                  onChange={updateForm("roles")}
                  placeholder="Portal Admin, Mobile App, Backend"
                  value={form.roles}
                />
                <p className="mt-1 text-xs text-slate-400">
                  Separate platforms or roles with commas.
                </p>
              </div>

              <button
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-wait disabled:opacity-70"
                disabled={isGenerating}
                type="submit"
              >
                {isGenerating ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Building your flowchart…
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="h-4 w-4" />
                    Generate &amp; Analyze Flowchart
                  </>
                )}
              </button>
            </form>
          </aside>

          <main className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  aria-pressed={activeTab === "flowchart"}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                    activeTab === "flowchart"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                  onClick={() => setActiveTab("flowchart")}
                  type="button"
                >
                  Flowchart View
                </button>
                <button
                  aria-pressed={activeTab === "analysis"}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                    activeTab === "analysis"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                  onClick={() => setActiveTab("analysis")}
                  type="button"
                >
                  AI Analysis
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  disabled={!flowchart || isExporting}
                  onClick={downloadPng}
                  type="button"
                >
                  {isExporting ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
                  ) : (
                    <Download aria-hidden="true" className="h-4 w-4" />
                  )}
                  {isExporting ? "Exporting…" : "Download PNG"}
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                  onClick={resetWorkspace}
                  type="button"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                className="mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:mx-5"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            <div
              aria-hidden={activeTab !== "flowchart"}
              className={activeTab === "flowchart" ? "block" : "hidden"}
            >
              {flowchart && (
                <div
                  aria-label="Flowchart pages"
                  className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 px-4 py-2 sm:px-5"
                >
                  {flowchart.pages.map((page, pageIndex) => {
                    const pageName =
                      page.name || page.title || `Page ${pageIndex + 1}`;
                    return (
                      <div
                        className="flex shrink-0 items-center gap-1"
                        key={`${pageIndex}-${pageName}`}
                      >
                        <button
                          aria-pressed={activePageIndex === pageIndex}
                          className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                            activePageIndex === pageIndex
                              ? "bg-indigo-50 text-indigo-700"
                              : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                          }`}
                          onClick={() => setActivePageIndex(pageIndex)}
                          type="button"
                        >
                          {pageIndex + 1}. {pageName}
                        </button>
                        <button
                          aria-label={`Delete ${pageName}`}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                          disabled={flowchart.pages.length === 1}
                          onClick={() => deletePage(pageIndex)}
                          type="button"
                        >
                          <span aria-hidden="true">&times;</span>
                        </button>
                      </div>
                    );
                  })}
                  <button
                    className="shrink-0 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    onClick={addPage}
                    type="button"
                  >
                    + Add Page
                  </button>
                </div>
              )}
              <div
                className="min-h-[520px] bg-slate-50 p-4 sm:p-6"
                ref={flowchartRef}
              >
                {flowchart && activePage ? (
                  <>
                    <div className="mb-6 text-center">
                      <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-sm ring-1 ring-slate-200">
                        <FileImage aria-hidden="true" className="h-3.5 w-3.5" />
                        System &amp; Feature Flow
                      </div>
                      <h2 className="text-xl font-semibold text-slate-900">
                        {activePage.title || activePage.name || flowchart.title}
                      </h2>
                      {(activePage.subtitle || flowchart.subtitle) && (
                        <p className="mt-1 text-sm text-slate-500">
                          {activePage.subtitle || flowchart.subtitle}
                        </p>
                      )}
                    </div>
                    {activeLanes.length > 0 ? (
                      <div className={gridClass}>
                        {activeLanes.map((lane, laneIndex) => (
                          <FlowchartLane
                            className={
                              activeLanes.length >= 4 ? "min-w-[320px] flex-1" : ""
                            }
                            key={`${laneIndex}-${lane.name}`}
                            lane={lane}
                            laneIndex={laneIndex}
                            onEdit={(edit) =>
                              updateFlowchartText({
                                ...edit,
                                pageIndex: activePageIndex,
                              })
                            }
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="py-12 text-center text-sm text-slate-500">
                        This page has no lanes yet.
                      </p>
                    )}
                    <p className="mt-5 text-center text-xs text-slate-400">
                      Click any lane or step label to edit it.
                    </p>
                  </>
                ) : (
                  <div className="flex min-h-[472px] flex-col items-center justify-center px-6 text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                      <Workflow aria-hidden="true" className="h-6 w-6" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-800">
                      Your flowchart will appear here
                    </h2>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                      Submit the feature brief to generate a flowchart and
                      analysis with Gemini.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {activeTab === "analysis" && flowchart && (
              <div className="min-h-[520px] space-y-4 bg-slate-50 p-4 sm:p-6">
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-slate-900">
                    AI Analysis
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Review potential risks, edge cases, and implementation tasks.
                  </p>
                </div>
                <AnalysisCard
                  items={flowchart.analysis.security_gaps}
                  theme="bg-rose-500"
                  title="Security gaps"
                />
                <AnalysisCard
                  items={flowchart.analysis.missing_edge_cases}
                  theme="bg-amber-500"
                  title="Missing edge cases"
                />
                <AnalysisCard
                  items={flowchart.analysis.dev_checklist}
                  theme="bg-emerald-500"
                  title="Development checklist"
                />
              </div>
            )}
            {activeTab === "analysis" && !flowchart && (
              <div className="flex min-h-[520px] flex-col items-center justify-center bg-slate-50 px-6 text-center">
                <h2 className="text-base font-semibold text-slate-800">
                  No analysis available yet
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Generate a flowchart first to see the Gemini analysis.
                </p>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
