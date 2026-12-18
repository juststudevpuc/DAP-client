// Shared Gemini API key storage used by every BYOK Gemini feature.
// Keep the legacy storage key name so existing saved keys keep working.
export const GEMINI_API_KEY_STORAGE = 'flowchart_gemini_api_key';
export const GEMINI_API_KEY_EVENT = 'dap:gemini-api-key-changed';

export const getSavedGeminiApiKey = () => {
    try {
        return localStorage.getItem(GEMINI_API_KEY_STORAGE)?.trim() || '';
    } catch {
        return '';
    }
};

const notifyGeminiKeyChanged = () => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(GEMINI_API_KEY_EVENT));
    }
};

export const saveGeminiApiKey = (value) => {
    const key = String(value ?? '').trim();
    if (key) {
        localStorage.setItem(GEMINI_API_KEY_STORAGE, key);
    } else {
        localStorage.removeItem(GEMINI_API_KEY_STORAGE);
    }
    notifyGeminiKeyChanged();
    return key;
};

export const clearGeminiApiKey = () => {
    localStorage.removeItem(GEMINI_API_KEY_STORAGE);
    notifyGeminiKeyChanged();
};

export const hasSavedGeminiApiKey = () => Boolean(getSavedGeminiApiKey());

export const getGeminiApiKeyHeaders = () => {
    const key = getSavedGeminiApiKey();
    return key ? { 'X-Gemini-Api-Key': key } : {};
};
