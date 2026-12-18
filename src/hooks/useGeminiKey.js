import { useCallback, useEffect, useState } from 'react';
import {
    GEMINI_API_KEY_EVENT,
    GEMINI_API_KEY_STORAGE,
    clearGeminiApiKey,
    getSavedGeminiApiKey,
    saveGeminiApiKey,
} from '../services/geminiKey';

/**
 * Shared BYOK Gemini key state for all AI features.
 * The key lives only in the browser and is sent per request via the X-Gemini-Api-Key header.
 */
export default function useGeminiKey() {
    const [savedApiKey, setSavedApiKey] = useState(() => getSavedGeminiApiKey());
    const [apiKeyDraft, setApiKeyDraft] = useState(() => getSavedGeminiApiKey());
    const [apiKeyError, setApiKeyError] = useState('');

    useEffect(() => {
        const syncFromStorage = () => {
            const key = getSavedGeminiApiKey();
            setSavedApiKey(key);
            setApiKeyDraft(key);
        };

        const onStorage = (event) => {
            if (!event.key || event.key === GEMINI_API_KEY_STORAGE) {
                syncFromStorage();
            }
        };

        window.addEventListener('storage', onStorage);
        window.addEventListener(GEMINI_API_KEY_EVENT, syncFromStorage);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(GEMINI_API_KEY_EVENT, syncFromStorage);
        };
    }, []);

    const saveApiKey = useCallback(() => {
        try {
            const key = saveGeminiApiKey(apiKeyDraft);
            setSavedApiKey(key);
            setApiKeyDraft(key);
            setApiKeyError('');
            return key;
        } catch (error) {
            setApiKeyError(
                error instanceof Error ? error.message : 'Unable to save the API key.',
            );
            return '';
        }
    }, [apiKeyDraft]);

    const clearApiKey = useCallback(() => {
        try {
            clearGeminiApiKey();
            setSavedApiKey('');
            setApiKeyDraft('');
            setApiKeyError('');
        } catch (error) {
            setApiKeyError(
                error instanceof Error ? error.message : 'Unable to clear the API key.',
            );
        }
    }, []);

    return {
        savedApiKey,
        hasApiKey: Boolean(savedApiKey),
        apiKeyDraft,
        setApiKeyDraft,
        saveApiKey,
        clearApiKey,
        apiKeyError,
    };
}
