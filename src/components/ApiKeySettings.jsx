import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const INPUT_CLASS =
    'mt-0 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-10 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-500/20';

export default function ApiKeySettings({
    savedApiKey,
    apiKeyDraft,
    onDraftChange,
    onSave,
    onClear,
    error = '',
    emptyLabel = 'Using default key',
    id = 'api-key-settings',
    inputId = 'gemini-api-key',
    className = '',
}) {
    const [showApiKey, setShowApiKey] = useState(false);

    return (
        <details
            className={`group rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40 ${className}`}
            id={id}
        >
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <span>API Key Settings</span>
                <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        savedApiKey
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                >
                    {savedApiKey ? 'Using your API key' : emptyLabel}
                </span>
            </summary>
            <div className="space-y-3 border-t border-slate-200 px-3 py-3 dark:border-slate-700">
                <label
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                    htmlFor={inputId}
                >
                    Gemini API key
                </label>
                <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                        <input
                            autoComplete="off"
                            className={INPUT_CLASS}
                            id={inputId}
                            onChange={(event) => onDraftChange(event.target.value)}
                            placeholder="Paste your API key"
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeyDraft}
                        />
                        <button
                            aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300"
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
                {error ? (
                    <p className="text-xs text-red-600 dark:text-rose-400" role="alert">
                        {error}
                    </p>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                        className="text-xs text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400"
                        href="https://aistudio.google.com/apikey"
                        rel="noopener noreferrer"
                        target="_blank"
                    >
                        Get a free key from Google AI Studio
                    </a>
                    <div className="flex gap-2">
                        <button
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                            onClick={onClear}
                            type="button"
                        >
                            Clear
                        </button>
                        <button
                            className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                            onClick={onSave}
                            type="button"
                        >
                            Save
                        </button>
                    </div>
                </div>
            </div>
        </details>
    );
}
