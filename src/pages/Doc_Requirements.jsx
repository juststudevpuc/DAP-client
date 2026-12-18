import { useEffect, useState } from "react";
import {
  Check,
  FilePlus2,
  FileText,
  FolderOpen,
  LoaderCircle,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import "@fontsource/noto-sans-khmer";
import Swal from "sweetalert2";
import { apiService, getSavedGeminiApiKey } from "../services/api";

const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 3500,
  timerProgressBar: true,
});

const FIELD_MAP = {
  company: "company",
  businessType: "business_type",
  code: "code",
  package: "package",
  requestName: "request_name",
  position: "position",
  requestDate: "request_date",
  salesperson: "salesperson",
  usage: "usage",
  important: "important",
  requirementSummary: "requirement_summary",
  impactOfRequirement: "impact_of_requirement",
  purpose: "purpose",
   proposedSolutionByClients: "proposed_solution",
  preparedByName: "prepared_by_name",
  preparedByDate: "prepared_by_date",
  confirmedByName: "confirmed_by_name",
  confirmedByDate: "confirmed_by_date",
  checkedByName: "checked_by_name",
  checkedByDate: "checked_by_date",
  approvedByName: "approved_by_name",
  approvedByDate: "approved_by_date",
};

const REQUEST_FIELDS = [
  ["company", "Company"],
  ["businessType", "Business Type"],
  ["code", "Code"],
  ["package", "Package"],
  ["requestName", "Request Name"],
  ["position", "Position"],
  ["requestDate", "Request Date"],
  ["salesperson", "Salesperson"],
  ["usage", "Usage"],
  ["important", "Important"],
];

const SIGN_OFFS = [
  ["preparedBy", "Prepared By"],
  ["confirmedBy", "Confirmed By"],
  ["checkedBy", "Checked By"],
  ["approvedBy", "Approved By"],
];

const AI_REQUIREMENT_FIELDS = [
  {
    apiField: "requirement_summary",
    formField: "requirementSummary",
    label: "Requirement Summary",
  },
  {
    apiField: "impact_of_requirement",
    formField: "impactOfRequirement",
    label: "Impact Of The Requirement",
  },
  { apiField: "purpose", formField: "purpose", label: "Purpose" },
  {
    apiField: "proposed_solution",
    formField: "proposedSolutionByClients",
    label: "Proposed Solution by Clients",
  },
];

const INPUT_BASE_CLASS =
  "mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:[&>option]:bg-slate-900";
const INPUT_CLASS = `${INPUT_BASE_CLASS} border-slate-200 focus:border-indigo-400 focus:ring-indigo-100 dark:border-slate-700 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20`;
const ERROR_INPUT_CLASS = `${INPUT_BASE_CLASS} border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-rose-500/60 dark:focus:border-rose-500 dark:focus:ring-rose-500/30`;

function getInputClass(error) {
  return error ? ERROR_INPUT_CLASS : INPUT_CLASS;
}

function getFieldError(fieldErrors, name) {
  const messages = fieldErrors[FIELD_MAP[name] || name] || fieldErrors[name];
  if (Array.isArray(messages)) return messages[0] || "";
  return typeof messages === "string" ? messages : "";
}

function getToday() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function createEmptyForm() {
  return {
    company: "",
    businessType: "",
    code: "",
    package: "",
    requestName: "",
    position: "",
    requestDate: getToday(),
    salesperson: "",
    usage: "daily",
    important: "Medium",
    requirementSummary: "",
    impactOfRequirement: "",
    purpose: "",
    proposedSolutionByClients: "",
    preparedByName: "",
    preparedByDate: "",
    confirmedByName: "",
    confirmedByDate: "",
    checkedByName: "",
    checkedByDate: "",
    approvedByName: "",
    approvedByDate: "",
  };
}

function unwrapResponse(response) {
  return response?.data?.data || response?.data || response || {};
}

function normalizeRecord(record) {
  const normalized = { id: record.id };
  for (const [field, apiField] of Object.entries(FIELD_MAP)) {
    normalized[field] = record[field] ?? record[apiField] ?? "";
  }
  return normalized;
}

function toApiPayload(form) {
  return Object.fromEntries(
    Object.entries(FIELD_MAP).map(([field, apiField]) => [
      apiField,
      form[field],
    ]),
  );
}

function printableDate(value, placeholder = ".... / .... / .........") {
  if (!value) return placeholder;
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function getGeneratedRequirement(response) {
  const result = response?.data?.data || response?.data || response || {};
  const generated = Object.fromEntries(
    AI_REQUIREMENT_FIELDS.map(({ apiField }) => [apiField, result[apiField]]),
  );
  if (
    AI_REQUIREMENT_FIELDS.some(
      ({ apiField }) => typeof generated[apiField] !== "string",
    )
  ) {
    throw new Error("The AI response did not include all four requirement details.");
  }
  return generated;
}

function getAiGenerationError(error) {
  const status = error?.response?.status;
  const message =
    error?.response?.data?.message || error?.response?.data?.error;
  if (typeof message === "string" && message) return message;
  if (status === 401 || status === 403) {
    return `The Gemini API key was rejected (HTTP ${status}). Check your saved key or use the default key.`;
  }
  if (status === 429) return "The AI service rate limit has been reached. Please try again shortly.";
  if (status === 503) return "The AI service is busy right now. Please try again shortly.";
  return error?.message || "Unable to generate requirement details.";
}

function TextInput({ name, label, value, onChange, type = "text", error }) {
  return (
    <label className="block min-w-0 text-xs font-medium text-slate-600 dark:text-slate-300">
      {label}
      <input
        aria-describedby={error ? `${name}-error` : undefined}
        aria-invalid={Boolean(error)}
        className={getInputClass(error)}
        name={name}
        onChange={onChange}
        type={type}
        value={value}
      />
      {error && (
        <span className="mt-1 text-xs text-red-600 dark:text-rose-400" id={`${name}-error`}>
          {error}
        </span>
      )}
    </label>
  );
}

function RequirementPreview({ form }) {
  const infoCell = (label, value) => (
    <td className="w-1/2 align-top whitespace-pre-wrap break-words border border-black px-2.5 py-2 [overflow-wrap:anywhere]">
      <strong>{label}:</strong> {label === "Request Date" ? printableDate(value, "") : value}
    </td>
  );

  return (
    <article
      className="mx-auto flex min-h-[297mm] w-[210mm] max-w-[210mm] flex-col justify-between border border-slate-200 bg-white p-8 text-slate-900 shadow-lg"
      id="printable-doc-requirement"
    >
      <div>
        <header className="mb-5 flex items-center justify-between gap-5 border-b border-gray-300 pb-4">
          <h2 className="text-xl font-bold tracking-tight">
            Requirement Request Form
          </h2>
          <div className="flex items-center gap-2.5 text-right">
            <img
              alt="CheckinMe logo"
              className="h-12 w-12 object-contain"
              src="/checkinmelogo2.png"
            />
            <div>
              <p className="text-lg font-bold leading-tight text-blue-700">
                CheckinMe
              </p>
              <p className="text-[10px] text-slate-500">Automate Workplace</p>
            </div>
          </div>
        </header>

        <table className="w-full table-fixed border-collapse border border-black text-[11px] leading-4">
          <colgroup>
            <col className="w-1/2" />
            <col className="w-1/2" />
          </colgroup>
          <tbody>
            <tr>
              <th
                className="border border-black bg-[#4A86E8] py-2 text-center text-sm font-bold text-white"
                colSpan={2}
              >
                Request Information
              </th>
            </tr>
            {[0, 1, 2, 3, 4].map((rowIndex) => {
              const left = REQUEST_FIELDS[rowIndex * 2];
              const right = REQUEST_FIELDS[rowIndex * 2 + 1];
              return (
                <tr key={left[0]}>
                  {infoCell(
                    left[1],
                    form[left[0]],
                  )}
                  {infoCell(
                    right[1],
                    form[right[0]],
                  )}
                </tr>
              );
            })}
            <tr>
              <th className="border border-black bg-[#D9D9D9] px-2 py-1.5 text-center font-bold">
                Requirement Summary
              </th>
              <th className="border border-black bg-[#D9D9D9] px-2 py-1.5 text-center font-bold">
                Impact Of The Requirement
              </th>
            </tr>
            <tr>
              <td className="align-top whitespace-pre-wrap break-words border border-black p-3 [overflow-wrap:anywhere]">
                <div className="h-auto min-h-[200px] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {form.requirementSummary}
                </div>
              </td>
              <td className="align-top whitespace-pre-wrap break-words border border-black p-3 [overflow-wrap:anywhere]">
                <div className="h-auto min-h-[200px] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {form.impactOfRequirement}
                </div>
              </td>
            </tr>
            <tr>
              <th className="border border-black bg-[#D9D9D9] px-2 py-1.5 text-center font-bold">
                Purpose
              </th>
              <th className="border border-black bg-[#D9D9D9] px-2 py-1.5 text-center font-bold">
                Proposed Solution by Clients
              </th>
            </tr>
            <tr>
              <td className="align-top whitespace-pre-wrap break-words border border-black p-3 [overflow-wrap:anywhere]">
                <div className="h-auto min-h-[140px] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {form.purpose}
                </div>
              </td>
              <td className="align-top whitespace-pre-wrap break-words border border-black p-3 [overflow-wrap:anywhere]">
                <div className="h-auto min-h-[140px] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {form.proposedSolutionByClients}
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="grid grid-cols-4 border-x border-b border-black text-[10px] leading-4">
          {SIGN_OFFS.map(([prefix, label], index) => (
            <section
              className={`min-w-0 px-2 py-2 ${
                index < SIGN_OFFS.length - 1 ? "border-r border-black" : ""
              }`}
              key={prefix}
            >
              <h3 className="mb-2 text-center font-bold">{label}</h3>
              <p className="break-words [overflow-wrap:anywhere]">
                Date: {printableDate(form[`${prefix}Date`])}
              </p>
              <p className="mt-1 break-words">
                Name: {form[`${prefix}Name`] || "..................."}
              </p>
            </section>
          ))}
        </div>
      </div>

      <footer
        className="mt-6 text-center text-[9px] leading-5 text-slate-700"
        style={{ fontFamily: '"Noto Sans Khmer", sans-serif' }}
      >
        អាសយដ្ឋាន៖ ផ្ទះលេខ ៤៦, ផ្លូវលេខ ៣៧១ សង្កាត់បឹងទំពុន ខណ្ឌមានជ័យ រាជធានីភ្នំពេញ
        ទូរស័ព្ទ៖ ០១០ ៥៦២-០១៩
      </footer>
    </article>
  );
}

export default function Doc_Requirements() {
  const [form, setForm] = useState(createEmptyForm);
  const [savedRecords, setSavedRecords] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [isSavedOpen, setIsSavedOpen] = useState(false);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingTelegram, setIsSendingTelegram] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [hasSavedGeminiApiKey, setHasSavedGeminiApiKey] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLanguage, setAiLanguage] = useState("auto");
  const [aiGenerated, setAiGenerated] = useState(null);
  const [aiError, setAiError] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  useEffect(() => {
    document.body.classList.add("doc-requirements-print");
    return () => document.body.classList.remove("doc-requirements-print");
  }, []);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    const apiField = FIELD_MAP[name] || name;
    setFieldErrors((current) => {
      if (!current[apiField] && !current[name]) return current;
      const next = { ...current };
      delete next[apiField];
      delete next[name];
      return next;
    });
  };

  const set422FieldErrors = (error) => {
    const errors = error?.response?.data?.errors;
    if (
      error?.response?.status !== 422 ||
      !errors ||
      typeof errors !== "object" ||
      Array.isArray(errors)
    ) {
      return false;
    }

    setFieldErrors(errors);
    return true;
  };

  const loadSavedRecords = async () => {
    setIsLoadingRecords(true);
    setErrorMessage("");
    try {
      const response = await apiService.getDocRequirements();
      const records = Array.isArray(response)
        ? response
        : response?.doc_requirements || response?.requirements || [];
      setSavedRecords(records.map(normalizeRecord));
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message ||
          error.message ||
          "Unable to load saved requirements.",
      );
    } finally {
      setIsLoadingRecords(false);
    }
  };

  const toggleSavedRecords = () => {
    const shouldOpen = !isSavedOpen;
    setIsSavedOpen(shouldOpen);
    if (shouldOpen) void loadSavedRecords();
  };

  const startNewForm = () => {
    setForm(createEmptyForm());
    setSelectedId(null);
    setFieldErrors({});
    setErrorMessage("");
    setSuccessMessage("");
  };

  const loadRecord = (record) => {
    setForm({ ...createEmptyForm(), ...record });
    setSelectedId(record.id);
    setFieldErrors({});
    setErrorMessage("");
    setSuccessMessage("");
    setIsSavedOpen(false);
  };

  const saveRequirement = async () => {
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const payload = toApiPayload(form);
      const response = selectedId
        ? await apiService.updateDocRequirement(selectedId, payload)
        : await apiService.createDocRequirement(payload);
      const savedRecord = normalizeRecord(unwrapResponse(response));
      const id = savedRecord.id ?? selectedId;
      const nextRecord = { ...form, id };
      setFieldErrors({});
      setSelectedId(id);
      setSavedRecords((current) => {
        const existingIndex = current.findIndex((record) => record.id === id);
        if (existingIndex < 0) return [...current, nextRecord];
        return current.map((record) =>
          record.id === id ? nextRecord : record,
        );
      });
      setSuccessMessage("Requirement saved.");
    } catch (error) {
      if (!set422FieldErrors(error)) {
        setErrorMessage(
          error?.response?.data?.message ||
            error.message ||
            "Unable to save this requirement.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const sendToTelegram = async () => {
    setIsSendingTelegram(true);
    try {
      const payload = toApiPayload(form);
      if (selectedId != null) {
        await apiService.updateDocRequirement(selectedId, payload);
      }
      const response = await apiService.sendDocRequirementToTelegram(
        selectedId,
        selectedId == null ? payload : undefined,
      );
      if (response?.success === false) {
        throw new Error(response.message || "Unable to send the requirement.");
      }
      setFieldErrors({});
      await Toast.fire({
        icon: "success",
        title: response?.message || "Requirement sent to Telegram.",
      });
    } catch (error) {
      if (set422FieldErrors(error)) {
        await Toast.fire({
          icon: "error",
          title: "Please correct the highlighted fields.",
        });
      } else {
        await Toast.fire({
          icon: "error",
          title:
            error?.response?.data?.message ||
            error.message ||
            "Unable to send the requirement to Telegram.",
        });
      }
    } finally {
      setIsSendingTelegram(false);
    }
  };

  const deleteRecord = async (record) => {
    if (!window.confirm(`Delete "${record.requestName || "this requirement"}"?`)) {
      return;
    }
    setDeletingId(record.id);
    setErrorMessage("");
    try {
      await apiService.deleteDocRequirement(record.id);
      setSavedRecords((current) =>
        current.filter((savedRecord) => savedRecord.id !== record.id),
      );
      if (selectedId === record.id) startNewForm();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message ||
          error.message ||
          "Unable to delete this requirement.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const openAiGenerator = () => {
    setHasSavedGeminiApiKey(Boolean(getSavedGeminiApiKey()));
    setAiError("");
    setIsAiModalOpen(true);
  };

  const generateAiRequirement = async (event) => {
    event?.preventDefault();
    if (!aiPrompt.trim()) {
      setAiError("Describe the requirement you want to generate.");
      return;
    }

    setIsGeneratingAi(true);
    setAiError("");
    try {
      const response = await apiService.generateDocRequirement({
        prompt: aiPrompt.trim(),
        language: aiLanguage,
        company: form.company,
        business_type: form.businessType,
        package: form.package,
        request_name: form.requestName,
      });
      setAiGenerated(getGeneratedRequirement(response));
    } catch (error) {
      setAiError(getAiGenerationError(error));
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const acceptGeneratedRequirement = () => {
    if (!aiGenerated) return;
    setForm((current) => ({
      ...current,
      ...Object.fromEntries(
        AI_REQUIREMENT_FIELDS.map(({ apiField, formField }) => [
          formField,
          aiGenerated[apiField],
        ]),
      ),
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      for (const { apiField, formField } of AI_REQUIREMENT_FIELDS) {
        delete next[apiField];
        delete next[formField];
      }
      return next;
    });
    setIsAiModalOpen(false);
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6">
      <div className="mx-auto max-w-[1800px]">
        <header className="doc-requirements-no-print mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <FileText aria-hidden="true" className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Doc Requirements
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Create, save, and print a requirement request.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"
              onClick={openAiGenerator}
              type="button"
            >
              ✨ AI Generate
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={toggleSavedRecords}
              type="button"
            >
              <FolderOpen aria-hidden="true" className="h-4 w-4" />
              Saved Requirements
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={startNewForm}
              type="button"
            >
              <FilePlus2 aria-hidden="true" className="h-4 w-4" />
              + New Form
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
              disabled={isSaving}
              onClick={saveRequirement}
              type="button"
            >
              {isSaving ? (
                <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <Save aria-hidden="true" className="h-4 w-4" />
              )}
              {isSaving ? "Saving…" : "Save Requirement"}
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => window.print()}
              type="button"
            >
              <FileText aria-hidden="true" className="h-4 w-4" />
              Export PDF
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-700 shadow-sm hover:bg-sky-100 disabled:cursor-wait disabled:opacity-70 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
              disabled={isSendingTelegram}
              onClick={sendToTelegram}
              type="button"
            >
              {isSendingTelegram ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin"
                />
              ) : (
                <Send aria-hidden="true" className="h-4 w-4" />
              )}
              {isSendingTelegram ? "Sending…" : "Send to Telegram"}
            </button>
          </div>
        </header>

        {(errorMessage || successMessage) && (
          <div
            className={`doc-requirements-no-print mb-4 rounded-lg border px-4 py-3 text-sm ${
              errorMessage
                ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
            }`}
            role={errorMessage ? "alert" : "status"}
          >
            {errorMessage || successMessage}
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="doc-requirements-no-print space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    Request Information
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Basic details about this request.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  1 of 3
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {REQUEST_FIELDS.map(([name, label]) =>
                  name === "important" ? (
                    <label
                      className="block min-w-0 text-xs font-medium text-slate-600 dark:text-slate-300"
                      key={name}
                    >
                      {label}
                      <select
                        aria-describedby={
                          getFieldError(fieldErrors, name)
                            ? `${name}-error`
                            : undefined
                        }
                        aria-invalid={Boolean(getFieldError(fieldErrors, name))}
                        className={getInputClass(
                          getFieldError(fieldErrors, name),
                        )}
                        name={name}
                        onChange={updateForm}
                        value={form[name]}
                      >
                        {["Low", "Medium", "High", "Urgent"].map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                      </select>
                      {getFieldError(fieldErrors, name) && (
                        <span
                          className="mt-1 text-xs text-red-600 dark:text-rose-400"
                          id={`${name}-error`}
                        >
                          {getFieldError(fieldErrors, name)}
                        </span>
                      )}
                    </label>
                  ) : (
                    <TextInput
                      error={getFieldError(fieldErrors, name)}
                      key={name}
                      label={label}
                      name={name}
                      onChange={updateForm}
                      type={name === "requestDate" ? "date" : "text"}
                      value={form[name]}
                    />
                  ),
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    Requirement Details
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Describe the request and its expected outcome.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  2 of 3
                </span>
              </div>
              <div className="space-y-3">
                {[
                  ["requirementSummary", "Requirement Summary"],
                  ["impactOfRequirement", "Impact Of The Requirement"],
                  ["purpose", "Purpose"],
                  ["proposedSolutionByClients", "Proposed Solution by Clients"],
                ].map(([name, label]) => (
                  <label
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                    htmlFor={name}
                    key={name}
                  >
                    {label}
                    <textarea
                      aria-describedby={
                        getFieldError(fieldErrors, name)
                          ? `${name}-error`
                          : undefined
                      }
                      aria-invalid={Boolean(getFieldError(fieldErrors, name))}
                      className={`${getInputClass(
                        getFieldError(fieldErrors, name),
                      )} min-h-24 resize-y leading-5`}
                      id={name}
                      name={name}
                      onChange={updateForm}
                      value={form[name]}
                    />
                    {getFieldError(fieldErrors, name) && (
                      <span
                        className="mt-1 text-xs text-red-600 dark:text-rose-400"
                        id={`${name}-error`}
                      >
                        {getFieldError(fieldErrors, name)}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    Sign-offs <span className="font-normal text-slate-400 dark:text-slate-500">(Optional)</span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Add names and dates for review and approval.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  3 of 3
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {SIGN_OFFS.map(([prefix, label]) => (
                  <fieldset
                    className="min-w-0 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                    key={prefix}
                  >
                    <legend className="px-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {label}
                    </legend>
                    <div className="space-y-2">
                      <TextInput
                        error={getFieldError(
                          fieldErrors,
                          `${prefix}Name`,
                        )}
                        label="Name"
                        name={`${prefix}Name`}
                        onChange={updateForm}
                        value={form[`${prefix}Name`]}
                      />
                      <TextInput
                        error={getFieldError(
                          fieldErrors,
                          `${prefix}Date`,
                        )}
                        label="Date"
                        name={`${prefix}Date`}
                        onChange={updateForm}
                        type="date"
                        value={form[`${prefix}Date`]}
                      />
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>
          </section>

          <section className="min-w-0 overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-inner dark:border-slate-800 dark:bg-slate-800/40 sm:p-6">
            <div className="doc-requirements-no-print mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Live Document Preview
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  A4 portrait · updates as you type
                </p>
              </div>
              <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                A4
              </span>
            </div>
            <RequirementPreview form={form} />
          </section>
        </div>
      </div>

      {isAiModalOpen && (
        <div className="doc-requirements-no-print fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <button
            aria-label="Close AI Requirement Generator"
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setIsAiModalOpen(false)}
            type="button"
          />
          <section
            aria-labelledby="ai-requirement-generator-title"
            aria-modal="true"
            className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
            role="dialog"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
              <div>
                <h2
                  className="text-lg font-semibold text-slate-900 dark:text-slate-100"
                  id="ai-requirement-generator-title"
                >
                  AI Requirement Generator
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Turn a rough idea into editable requirement details.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    hasSavedGeminiApiKey
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {hasSavedGeminiApiKey
                    ? "Using your saved API key"
                    : "Using default API key"}
                </span>
                <button
                  aria-label="Close modal"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  onClick={() => setIsAiModalOpen(false)}
                  type="button"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="space-y-5 px-5 py-5 sm:px-6">
              {!hasSavedGeminiApiKey && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  You can add your own key in{" "}
                  <Link
                    className="font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400"
                    to="/flowchart-analyze#api-key-settings"
                  >
                    Flowchart Analyze API Key Settings
                  </Link>
                  .
                </p>
              )}

              <form className="space-y-4" onSubmit={generateAiRequirement}>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Step 1 — Input Form
                </h3>
                <div>
                  <label
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                    htmlFor="ai-requirement-prompt"
                  >
                    Describe the requirement you want...
                  </label>
                  <textarea
                    className="mt-1.5 min-h-32 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm leading-5 text-slate-800 shadow-sm outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20 dark:disabled:bg-slate-800"
                    disabled={isGeneratingAi}
                    id="ai-requirement-prompt"
                    onChange={(event) => {
                      setAiPrompt(event.target.value);
                      setAiGenerated(null);
                    }}
                    placeholder="Share your idea in Khmer or English..."
                    value={aiPrompt}
                  />
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Language
                    <select
                      className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20 dark:disabled:bg-slate-800 dark:[&>option]:bg-slate-900"
                      disabled={isGeneratingAi}
                      onChange={(event) => {
                        setAiLanguage(event.target.value);
                        setAiGenerated(null);
                      }}
                      value={aiLanguage}
                    >
                      <option value="auto">Auto</option>
                      <option value="english">English</option>
                      <option value="khmer">Khmer</option>
                    </select>
                  </label>
                  <button
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
                    disabled={isGeneratingAi}
                    type="submit"
                  >
                    {isGeneratingAi ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin"
                      />
                    ) : (
                      <Sparkles aria-hidden="true" className="h-4 w-4" />
                    )}
                    {isGeneratingAi ? "Generating…" : "Generate"}
                  </button>
                </div>
              </form>

              {aiError && (
                <div
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  role="alert"
                >
                  {aiError}
                </div>
              )}

              {aiGenerated && (
                <section aria-label="Generated requirement preview" className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Step 2 — Review Preview
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Review the generated content before filling the form.
                    </p>
                  </div>
                  {AI_REQUIREMENT_FIELDS.some(
                    ({ formField }) => form[formField]?.trim(),
                  ) && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                      Accepting will replace the current text in the 4 requirement detail fields.
                    </p>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {AI_REQUIREMENT_FIELDS.map(({ apiField, label }) => (
                      <article
                        className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/40"
                        key={apiField}
                      >
                        <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {label}
                        </h4>
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-5 text-slate-600 dark:text-slate-300">
                          {aiGenerated[apiField]}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
              <button
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                onClick={() => setIsAiModalOpen(false)}
                type="button"
              >
                Cancel
              </button>
              {aiGenerated && (
                <>
                  <button
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:cursor-wait disabled:opacity-70 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                    disabled={isGeneratingAi}
                    onClick={() => void generateAiRequirement()}
                    type="button"
                  >
                    Regenerate
                  </button>
                  <button
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-70"
                    disabled={isGeneratingAi}
                    onClick={acceptGeneratedRequirement}
                    type="button"
                  >
                    Accept &amp; Fill Form
                  </button>
                </>
              )}
            </footer>
          </section>
        </div>
      )}

      {isSavedOpen && (
        <div className="doc-requirements-no-print fixed inset-0 z-50 flex justify-end">
          <button
            aria-label="Close saved requirements"
            className="absolute inset-0 cursor-default bg-slate-900/30"
            onClick={() => setIsSavedOpen(false)}
            type="button"
          />
          <aside
            aria-label="Saved requirements"
            className="relative flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            role="dialog"
            aria-modal="true"
          >
            <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                  Saved Requirements
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Load, edit, or delete a saved form.
                </p>
              </div>
              <button
                aria-label="Close drawer"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                onClick={() => setIsSavedOpen(false)}
                type="button"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto p-4">
              {isLoadingRecords ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400">
                  <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
                  Loading requirements…
                </div>
              ) : savedRecords.length > 0 ? (
                <ul className="space-y-2">
                  {savedRecords.map((record) => (
                    <li
                      className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                      key={record.id}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          className="min-w-0 flex-1 text-left"
                          onClick={() => loadRecord(record)}
                          type="button"
                        >
                          <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {record.requestName || "Untitled requirement"}
                          </span>
                          <span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">
                            {record.company || "No company"} ·{" "}
                            {printableDate(record.requestDate, "No request date")}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            aria-label={`Load ${record.requestName || "requirement"}`}
                            className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                            onClick={() => loadRecord(record)}
                            type="button"
                          >
                            <Check aria-hidden="true" className="h-4 w-4" />
                          </button>
                          <button
                            aria-label={`Delete ${record.requestName || "requirement"}`}
                            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
                            disabled={deletingId === record.id}
                            onClick={() => deleteRecord(record)}
                            type="button"
                          >
                            {deletingId === record.id ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="h-4 w-4 animate-spin"
                              />
                            ) : (
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-12 text-center">
                  <FolderOpen
                    aria-hidden="true"
                    className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600"
                  />
                  <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                    No saved requirements yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Save a form to find it here.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
