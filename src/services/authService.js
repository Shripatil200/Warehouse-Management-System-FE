import { PublicAPI } from "./api";

/* =========================
   🔐 AUTH APIs
========================= */

export const login = async (data) => {
    // api.js interceptor already rejects with a real Error on failure,
    // so we let it propagate — no try/catch needed here.
    const res = await PublicAPI.post("/auth/login", data);

    const { token, email, role, warehouseId } = res.data;

    if (!token) {
        throw new Error("Invalid login response: no token returned");
    }

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify({ email, role, warehouseId }));

    return res.data;
};

export const forgotPassword = async (data) => {
    const res = await PublicAPI.post("/auth/forgot-password", data);
    return res.data;
};

export const resetPassword = async (data) => {
    const res = await PublicAPI.post("/auth/reset-password", data);
    return res.data;
};

/* =========================
   🔐 OTP APIs
========================= */

export const sendEmailOtp = async (email) => {
    const res = await PublicAPI.post("/auth/otp/send-email", null, {
        params: { email },
    });
    return res.data;
};

export const verifyEmailOtp = async (data) => {
    const res = await PublicAPI.post("/auth/otp/verify-email", data);
    return res.data;
};

export const sendContactOtp = async (contact) => {
    const res = await PublicAPI.post("/auth/otp/send-contact", null, {
        params: { contact },
    });
    return res.data;
};

export const verifyContactOtp = async (data) => {
    const res = await PublicAPI.post("/auth/otp/verify-contact", data);
    return res.data;
};

/* =========================
   🔓 SESSION HELPERS
========================= */

export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
};

export const isAuthenticated = () => {
    return !!localStorage.getItem("token") && !!localStorage.getItem("user");
};