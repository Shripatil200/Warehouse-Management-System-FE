import { PrivateAPI } from "./api";

// Create Product
export const createProduct = (data) => PrivateAPI.post("/products", data);

// Get all products (paginated)
export const getProducts = (params = {}) => PrivateAPI.get("/products", { params });

// Create category
export const createCategory = (data) => PrivateAPI.post("/categories", data);

// Get all categories
export const getCategories = (params = {}) => PrivateAPI.get("/categories", { params });

/* =========================
   📊 INVENTORY REPORTS
========================= */

export const getGlobalSummary = (params = {}) => PrivateAPI.get("/inventory-reports/global-summary", { params });

export const getTransactionHistory = (params = {}) => PrivateAPI.get("/inventory-reports/transactions", { params });

export const getLowStockReport = (params = {}) => PrivateAPI.get("/inventory-reports/low-stock", { params });

export const getStockDetails = (params = {}) => PrivateAPI.get("/inventory-reports/stock-details", { params });