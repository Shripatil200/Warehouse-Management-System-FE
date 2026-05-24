import { PublicAPI, PrivateAPI } from "./api";

// Supplier Authentication & Registration (Public)
export const registerSupplier = (data) => PublicAPI.post("/supplier/register", data);
export const loginSupplier = async (data) => {
    try {
        const res = await PublicAPI.post("/supplier/login", data);
        const { token, email, role, supplierId } = res.data;
        if (!token) throw new Error("Invalid supplier login response");
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify({ email, role, supplierId }));
        return res.data;
    } catch (err) {
        throw new Error(err.response?.data || err.message);
    }
};

// Supplier Profile & Directory (Private)
export const getSupplierProfile = () => PrivateAPI.get("/supplier/me");
export const updateSupplierProfile = (data) => PrivateAPI.put("/supplier/me", data);
export const getAllSuppliers = (params = {}) => PrivateAPI.get("/supplier", { params });
export const getSupplierById = (id) => PrivateAPI.get(`/supplier/${id}`);
