import { PrivateAPI } from "./api";

/* ========================================================
   🏢 SUPPLIER MANAGEMENT (ADMIN / MANAGER OPERATED)
   ======================================================== */

// List all suppliers (paginated)
export const getAllSuppliers = (params = {}) => PrivateAPI.get("/suppliers", { params });

// Retrieve a single supplier record by ID
export const getSupplierById = (id) => PrivateAPI.get(`/suppliers/${id}`);

// Create a new supplier record
export const createSupplier = (data) => PrivateAPI.post("/suppliers", data);

// Update details for a supplier
export const updateSupplier = (id, data) => PrivateAPI.put(`/suppliers/${id}`, data);

// Deactivate/soft-delete a supplier record
export const deactivateSupplier = (id) => PrivateAPI.delete(`/suppliers/${id}`);
