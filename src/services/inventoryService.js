// src/services/inventoryService.js

import { PrivateAPI } from "./api";

/* =========================
   📦 PRODUCT APIs
========================= */

// Create Product
export const createProduct = (data) =>
    PrivateAPI.post("/products", data);

// Get all products (paginated)
export const getProducts = (params = {}) =>
    PrivateAPI.get("/products", { params });

// Get product by ID
export const getProductById = (id) =>
    PrivateAPI.get(`/products/${id}`);

// Update product
export const updateProduct = (id, data) =>
    PrivateAPI.put(`/products/${id}`, data);

// Delete (deactivate)
export const deleteProduct = (id) =>
    PrivateAPI.delete(`/products/${id}`);

// Activate product
export const activateProduct = (id) =>
    PrivateAPI.patch(`/products/${id}/activate`);


/* =========================
   🗂 CATEGORY APIs
========================= */

// Create category
export const createCategory = (data) =>
    PrivateAPI.post("/categories", data);

// Get all categories
export const getCategories = (params = {}) =>
    PrivateAPI.get("/categories", { params });

// Get category by ID
export const getCategoryById = (id) =>
    PrivateAPI.get(`/categories/${id}`);

// Update category
export const updateCategory = (id, data) =>
    PrivateAPI.put(`/categories/${id}`, data);

// Delete category
export const deleteCategory = (id) =>
    PrivateAPI.delete(`/categories/${id}`);

// Activate category
export const activateCategory = (id) =>
    PrivateAPI.patch(`/categories/${id}/activate`);

// Deactivate category
export const deactivateCategory = (id) =>
    PrivateAPI.patch(`/categories/${id}/deactivate`);