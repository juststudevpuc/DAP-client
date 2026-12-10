import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import Swal from 'sweetalert2';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '');
const apiBaseUrl = configuredApiBaseUrl
    ? (/\/api$/i.test(configuredApiBaseUrl)
        ? configuredApiBaseUrl
        : `${configuredApiBaseUrl}/api`)
    : 'http://localhost:8000/api';

// 1. Configure the base connection
const apiClient = axios.create({
    baseURL: apiBaseUrl,
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
    }
});

export const GEMINI_API_KEY_STORAGE = 'flowchart_gemini_api_key';

export const getSavedGeminiApiKey = () => {
    return localStorage.getItem(GEMINI_API_KEY_STORAGE)?.trim() || '';
};

// 2. Request Interceptor: Automatically attach the token
apiClient.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().token;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// 3. Response Interceptor: Catch unauthorized errors instantly
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (
            error.response &&
            error.response.status === 401 &&
            error.config?.url !== '/flowcharts/generate' &&
            error.config?.url !== '/doc-requirements/ai-generate'
        ) {
            if (!Swal.isVisible()) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Session Expired',
                    text: 'Your session has expired. Please log in again to continue.',
                    confirmButtonText: 'Go to Login',
                    confirmButtonColor: '#3b82f6',
                    allowOutsideClick: false,
                    allowEscapeKey: false
                }).then(() => {
                    useAuthStore.getState().logout();
                    window.location.href = '/login';
                });
            }
        }
        return Promise.reject(error);
    }
);

// 4. Export reusable functions for your components to call
export const apiService = {

    // --- Auth Endpoints ---
    login: async (credentials) => {
        const response = await apiClient.post('/login', credentials);
        return response.data;
    },

    register: async (userData) => {
        const response = await apiClient.post('/register', userData);
        return response.data;
    },

    logout: async () => {
        const response = await apiClient.post('/logout');
        return response.data;
    },

    // --- Weekly Plan Endpoints ---
    getCurrentWeeklyPlan: async () => {
        const response = await apiClient.get('/weekly-plans/current');
        return response.data.data;
    },

    getWeeklyPlans: async (params) => {
        const response = await apiClient.get('/weekly-plans', { params });
        return response.data.data || response.data;
    },

    generateFlowchart: async (flowchartInput) => {
        const apiKey = getSavedGeminiApiKey();
        const response = await apiClient.post('/flowcharts/generate', flowchartInput, {
            headers: apiKey ? { 'X-Gemini-Api-Key': apiKey } : {},
        });
        return response.data;
    },

    generateDocRequirement: async (data) => {
        const apiKey = getSavedGeminiApiKey();
        const response = await apiClient.post('/doc-requirements/ai-generate', data, {
            headers: apiKey ? { 'X-Gemini-Api-Key': apiKey } : {},
        });
        return response.data;
    },

    getDocRequirements: async () => {
        const response = await apiClient.get('/doc-requirements');
        return response.data.data || response.data;
    },

    createDocRequirement: async (data) => {
        const response = await apiClient.post('/doc-requirements', data);
        return response.data;
    },

    updateDocRequirement: async (id, data) => {
        const response = await apiClient.put(`/doc-requirements/${id}`, data);
        return response.data;
    },

    deleteDocRequirement: async (id) => {
        const response = await apiClient.delete(`/doc-requirements/${id}`);
        return response.data;
    },

    sendDocRequirementToTelegram: async (id, data) => {
        const endpoint = id == null
            ? '/doc-requirements/send-telegram'
            : `/doc-requirements/${id}/send-telegram`;
        const response = await apiClient.post(endpoint, data);
        return response.data;
    },

    getWeeklyPlan: async (planId) => {
        const response = await apiClient.get(`/weekly-plans/${planId}`);
        return response.data.data;
    },

    createWeeklyPlan: async (data) => {
        const response = await apiClient.post('/weekly-plans', data);
        return response.data.data || response.data;
    },

    updateDailyMetric: async (metricId, updateData) => {
        const response = await apiClient.patch(`/daily-metrics/${metricId}`, updateData);
        return response.data;
    },

    updateWeeklyPlan: async (planId, updateData) => {
        const response = await apiClient.patch(`/weekly-plans/${planId}`, updateData);
        return response.data;
    },

    deleteWeeklyPlan: async (id) => {
        const response = await apiClient.delete(`/weekly-plans/${id}`);
        return response.data;
    },

    completeWeeklyPlan: async (planId, summaryData) => {
        const response = await apiClient.post(`/weekly-plans/${planId}/complete`, summaryData);
        return response.data;
    },

    // --- Admin & Team Overview Endpoints ---
    getMemberPlan: async (params) => {
        const response = await apiClient.get('/admin/member-plan', { params });
        return response.data;
    },

    getTeamOverview: async (params) => {
        const response = await apiClient.get('/admin/team-reports', { params });
        return response.data.data || response.data;
    },

    getCompanySummary: async (params) => {
        const response = await apiClient.get('/admin/company-summary', { params });
        const raw = response.data;
        const unwrapped = raw?.data ?? raw;
        return {
            ...unwrapped,
            notes: raw?.notes ?? unwrapped?.notes ?? null,
        };
    },

    // --- Super Admin Endpoints ---
    getSuperAdminOverview: async () => {
        const response = await apiClient.get('/super-admin/overview');
        return response.data;
    },

    getAllUsers: async () => {
        const response = await apiClient.get('/admin/users');
        return response.data.data || response.data;
    },

    updateUserRole: async (userId, role) => {
        const response = await apiClient.patch(`/super-admin/users/${userId}/role`, { role });
        return response.data;
    },

    sendDailyImagesToTelegram: async (formData) => {
        const response = await apiClient.post('/telegram/send-daily-images', formData, {
            headers: {
                'Content-Type': undefined,
            },
        });
        return response.data;
    },
    
    sendWeeklyImagesToTelegram: async (formData) => {
        const response = await apiClient.post('/telegram/send-weekly-images', formData, {
            headers: {
                'Content-Type': undefined,
            },
        });
        return response.data;
    },

    deleteUser: async (userId) => {
        const response = await apiClient.delete(`/super-admin/users/${userId}`);
        return response.data;
    },

    getDepartments: async () => {
        const response = await apiClient.get('/super-admin/departments');
        return response.data;
    },

    createDepartment: async (department) => {
        const response = await apiClient.post('/super-admin/departments', department);
        return response.data;
    },

    updateDepartment: async (departmentId, department) => {
        const response = await apiClient.put(`/super-admin/departments/${departmentId}`, department);
        return response.data;
    },

    deleteDepartment: async (departmentId) => {
        const response = await apiClient.delete(`/super-admin/departments/${departmentId}`);
        return response.data;
    },

    getSuperAdminSettings: async () => {
        const response = await apiClient.get('/super-admin/settings');
        return response.data;
    },

    updateSuperAdminSettings: async (settings) => {
        const response = await apiClient.put('/super-admin/settings', settings);
        return response.data;
    },

    getSuperAdminIntegrations: async () => {
        const response = await apiClient.get('/super-admin/integrations');
        return response.data;
    },

    testTelegramIntegration: async () => {
        const response = await apiClient.post('/super-admin/integrations/telegram/test');
        return response.data;
    },

    testGeminiIntegration: async () => {
        const response = await apiClient.post('/super-admin/integrations/gemini/test');
        return response.data;
    },

    getSuperAdminAnnouncements: async () => {
        const response = await apiClient.get('/super-admin/announcements');
        return response.data;
    },

    createSuperAdminAnnouncement: async (announcement) => {
        const response = await apiClient.post('/super-admin/announcements', announcement);
        return response.data;
    },

    getSuperAdminAuditLogs: async (params) => {
        const response = await apiClient.get('/super-admin/audit-logs', { params });
        return response.data;
    },

    getSuperAdminHealth: async () => {
        const response = await apiClient.get('/super-admin/health');
        return response.data;
    },

    getSuperAdminSessions: async () => {
        const response = await apiClient.get('/super-admin/sessions');
        return response.data;
    },

    revokeSuperAdminSession: async (sessionId) => {
        const response = await apiClient.delete(`/super-admin/sessions/${sessionId}`);
        return response.data;
    },

    getSuperAdminSecurityOverview: async () => {
        const response = await apiClient.get('/super-admin/security');
        return response.data;
    },

    updateSuperAdminSecuritySettings: async (settings) => {
        const response = await apiClient.put('/super-admin/security/settings', settings);
        return response.data;
    },

    clearUserTelegram: async (userId) => {
        const response = await apiClient.patch(`/admin/users/${userId}/clear-telegram`);
        return response.data;
    },

    // --- Public Endpoints ---
    getPublicStats: async () => {
        const response = await apiClient.get('/public/stats');
        return response.data;
    },
    
    resetUserPasswordByAdmin: async (userId, passwordData) => {
        const response = await apiClient.put(`/admin/users/${userId}/reset-password`, passwordData);
        return response.data;
    },
    
    saveCompanySummaryNotes: async (payload) => {
        const response = await apiClient.post('/company-summary/notes', payload);
        return response.data;
    },

    // --- System Settings & Telegram Automation Endpoints ---
    getSystemSettings: async () => {
        const response = await apiClient.get('/admin/system-settings');
        return response.data;
    },

    toggleUserTelegramNotification: async (userId, data) => {
        const response = await apiClient.post(`/admin/users/${userId}/settings`, data);
        return response.data;
    },

    sendInstantTelegramTest: async (userId) => {
        const response = await apiClient.post(`/admin/users/${userId}/telegram-test`);
        return response.data;
    },
        // Add these inside export const apiService = { ... } in api.js:
    getAutoAlerts: async () => {
        const response = await apiClient.get('/admin/telegram/auto-alerts');
        return response.data;
    },
    toggleAutoAlerts: async (data) => {
        const response = await apiClient.post('/admin/telegram/auto-alerts', data);
        return response.data;
    },
            async getCompanySummaryByDateRange(startDate, endDate) {
        const response = await axios.get('/api/admin/company-summary', {
            params: { start_date: startDate, end_date: endDate },
            headers: { Authorization: `Bearer ${token}` }
        });
        return response.data;
        },
};

export default apiClient;