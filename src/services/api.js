import axios from "axios";

// Use a relative path so all API calls go through the Vite dev-server proxy.
// In production, set VITE_API_BASE_URL to your backend's full URL.
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

/* =========================
   🌐 PUBLIC API (NO TOKEN)
========================= */
export const PublicAPI = axios.create({
    baseURL: BASE_URL,
});

/* =========================
   🔐 PRIVATE API (WITH TOKEN)
========================= */
export const PrivateAPI = axios.create({
    baseURL: BASE_URL,
});

// Attach JWT
PrivateAPI.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/* =========================
   RESPONSE HANDLERS
========================= */

const handleResponse = (res) => ({
    success: true,
    data: res.data,
    message: res.data?.message || "Success",
});

const handleError = (err) => {
    // Force logout on expired/invalid token
    if (err.response?.status === 401) {
        localStorage.clear();
        window.location.href = "/login";
    }

    // Build a real Error object so callers can always use err.message
    // Priority: backend JSON message → backend plain-text body → network error → fallback
    const backendMsg =
        err?.response?.data?.message ||   // JSON body  { message: "..." }
        (typeof err?.response?.data === "string" && err.response.data) || // plain string body
        err?.message ||                    // network-level error (e.g. ERR_NETWORK)
        "Something went wrong";

    const error = new Error(backendMsg);
    error.status = err?.response?.status;
    error.data = err?.response?.data;
    return Promise.reject(error);
};

PublicAPI.interceptors.response.use(handleResponse, handleError);
PrivateAPI.interceptors.response.use(handleResponse, handleError);