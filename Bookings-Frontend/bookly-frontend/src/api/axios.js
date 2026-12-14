
import axios from 'axios';

// const API_URL = 'http://localhost:5065/api';
// const API_URL = 'https://laid-moderate-approach-savannah.trycloudflare.com/api';
const API_URL = 'https://bookings-b7c3.onrender.com/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    },
    withCredentials: true
});

// Shared refresh request
let refreshPromise = null;

// AuthContext callbacks
let onTokenRefreshed = null;
let onSessionExpired = null;

export function configureAuthHandlers(handlers) {
    onTokenRefreshed = handlers.onTokenRefreshed;
    onSessionExpired = handlers.onSessionExpired;
}

// Set or remove the access token
export function setAuthToken(token) {
    if (token) {
        api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common.Authorization;
    }
}

// Central refresh function.
// Every caller receives the same promise while a refresh is running.
export function refreshAccessToken() {
    if (!refreshPromise) {
        refreshPromise = axios.post(
            `${API_URL}/auth/refresh`,
            {},
            {
                withCredentials: true
            }
        )
        .then(response => {
            const newToken = response.data.accessToken;

            setAuthToken(newToken);
            onTokenRefreshed?.(newToken);

            return newToken;
        })
        .catch(error => {
            setAuthToken(null);
            onSessionExpired?.();

            throw error;
        })
        .finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

// Automatically refresh when an API request returns 401
api.interceptors.response.use(
    response => response,

    async error => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.includes('/auth/refresh') ||
            originalRequest.url?.includes('/auth/login') ||
            originalRequest.url?.includes('/auth/register') ||
            originalRequest.url?.includes('/auth/logout')
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            // This shares the same refresh request with every other caller.
            const newToken = await refreshAccessToken();

            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            return api(originalRequest);
        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    }
);

export default api;
