import axios from "axios";

const getBaseUrl = () => {
    const envUrl = import.meta.env.VITE_API_BASE_URL;
    if (envUrl && envUrl.includes("localhost")) {
        return envUrl.replace("localhost", window.location.hostname);
    }
    return envUrl;
};

const BASE_URL = getBaseUrl();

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
    if (err.response?.status === 401) {
        localStorage.clear();
        window.location.href = "/login";
    }

    return Promise.reject({
        success: false,
        message: err?.response?.data?.message || "Something went wrong",
    });
};

PublicAPI.interceptors.response.use(handleResponse, handleError);
PrivateAPI.interceptors.response.use(handleResponse, handleError);