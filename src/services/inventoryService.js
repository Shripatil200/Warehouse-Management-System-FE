import { PrivateAPI } from "./api";

// Products
export const createProduct = (data) => PrivateAPI.post("/products", data);
export const getProducts = (params = {}) => PrivateAPI.get("/products", { params });
export const updateProduct = (id, data) => PrivateAPI.put(`/products/${id}`, data);
export const deleteProduct = (id) => PrivateAPI.delete(`/products/${id}`);

// Categories
export const createCategory = (data) => PrivateAPI.post("/categories", data);
export const getCategories = (params = {}) => PrivateAPI.get("/categories", { params });
export const updateCategory = (id, data) => PrivateAPI.put(`/categories/${id}`, data);
export const deleteCategory = (id) => PrivateAPI.delete(`/categories/${id}`);

// Operator Verification & Moves
export const commitPickWithVerification = (params) => PrivateAPI.post("/inventory/pick/verify", null, { params });
export const transferStock = (params) => PrivateAPI.post("/inventory/transfer", null, { params });

/* =========================
   📊 INVENTORY REPORTS
========================= */

export const getGlobalSummary = (params = {}) => PrivateAPI.get("/inventory-reports/global-summary", { params });

export const getTransactionHistory = (params = {}) => PrivateAPI.get("/inventory-reports/transactions", { params });

export const getLowStockReport = (params = {}) => PrivateAPI.get("/inventory-reports/low-stock", { params });

export const getStockDetails = (params = {}) => PrivateAPI.get("/inventory-reports/stock-details", { params });