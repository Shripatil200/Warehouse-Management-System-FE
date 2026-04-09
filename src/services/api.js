import axios from "axios";

const API = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
});

// ✅ Attach token
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// ✅ Normalize responses
API.interceptors.response.use(
    (res) => ({
        success: true,
        data: res.data,
        message: res.data?.message || "Success",
    }),
    (err) => {
        if (err.response?.status === 401) {
            localStorage.clear();
            window.location.href = "/login";
        }

        return Promise.reject({
            success: false,
            message: err?.response?.data?.message || "Something went wrong",
        });
    }
);

export default API;