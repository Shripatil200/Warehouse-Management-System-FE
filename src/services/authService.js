import API from "./api";

export const login = async (data) => {
    try {
        const res = await API.post("/auth/login", data);

        const { token, email, role, warehouseId } = res.data;

        localStorage.setItem("token", token);


        const user = { email, role, warehouseId };
        localStorage.setItem("user", JSON.stringify(user));

        return res;
    } catch (err) {
        throw new Error(err.message);
    }
};

export const forgotPassword = async (data) => {
    try {
        return await API.post("/auth/forgot-password", data);
    } catch (err) {
        throw new Error(err.message);
    }
};

export const resetPassword = async (data) => {
    try {
        return await API.post("/auth/reset-password", data);
    } catch (err) {
        throw new Error(err.message);
    }
};

export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
};

export const isAuthenticated = () => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");

    return !!token && !!user;
};