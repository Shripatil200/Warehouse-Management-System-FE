import { PublicAPI } from "./api";

/* =========================
   🔐 AUTH APIs
========================= */

export const login = async (data) => {
    try {
        const res = await PublicAPI.post("/auth/login", data);

        // ✅ FIXED (backend returns direct object)
        const { token, email, role, warehouseId } = res.data;

        if (!token) {
            throw new Error("Invalid login response");
        }

        localStorage.setItem("token", token);
        localStorage.setItem(
            "user",
            JSON.stringify({ email, role, warehouseId })
        );

        return res.data;
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

export const forgotPassword = async (data) => {
    try {
        const res = await PublicAPI.post("/auth/forgot-password", data);
        return res.data;
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

export const resetPassword = async (data) => {
    try {
        const res = await PublicAPI.post("/auth/reset-password", data);
        return res.data;
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

/* =========================
   🔐 OTP APIs
========================= */

export const sendEmailOtp = async (email) => {
    try {
        const res = await PublicAPI.post("/auth/otp/send-email", null, {
            params: { email },
        });
        return res.data;
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

export const verifyEmailOtp = async (data) => {
    try {
        const res = await PublicAPI.post("/auth/otp/verify-email", data);
        return res.data; // { emailToken }
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

export const sendContactOtp = async (contact) => {
    try {
        const res = await PublicAPI.post("/auth/otp/send-contact", null, {
            params: { contact },
        });
        return res.data;
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

export const verifyContactOtp = async (data) => {
    try {
        const res = await PublicAPI.post("/auth/otp/verify-contact", data);
        return res.data; // { contactToken }
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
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