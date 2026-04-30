import { PrivateAPI } from "./api";

/* =========================
   👤 USER APIs (PRIVATE)
========================= */

// 🔍 Search Users (with pagination)
export const searchUsers = async ({
    query,
    role,
    status,
    page = 0,
    size = 15,
} = {}) => {
    try {
        const res = await PrivateAPI.get(`/user/search`, {
            params: {
                ...(query && { query }),
                ...(role && { role }),
                ...(status && { status }),
                page,
                size,
            },
        });

        return res.data;
    } catch (err) {
        throw err;
    }
};

// 📋 Get User by ID
export const getUserById = async (id) => {
    try {
        const res = await PrivateAPI.get(`/user/${id}`);
        return res.data;
    } catch (err) {
        throw err;
    }
};

// 🙋 Get My Profile
export const getMyProfile = async () => {
    try {
        const res = await PrivateAPI.get(`/user/me`);
        return res.data;
    } catch (err) {
        throw err;
    }
};

// ➕ Create User
export const createUser = async (data) => {
    try {
        const res = await PrivateAPI.post(`/user/create`, data);
        return res.data;
    } catch (err) {
        throw err;
    }
};

// ✏️ Update User
export const updateUser = async (id, data) => {
    try {
        const res = await PrivateAPI.put(`/user/${id}`, data);
        return res.data;
    } catch (err) {
        throw err;
    }
};

// 🔄 Update User Status
export const updateUserStatus = async (id, status) => {
    try {
        await PrivateAPI.patch(`/user/status`, null, {
            params: { id, status },
        });
    } catch (err) {
        throw err;
    }
};

// ❌ Delete User (Soft Delete)
export const deleteUser = async (id) => {
    try {
        await PrivateAPI.delete(`/user/${id}`);
    } catch (err) {
        throw err;
    }
};