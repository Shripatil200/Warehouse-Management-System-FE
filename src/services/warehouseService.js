import { PublicAPI, PrivateAPI } from "./api";

/* =========================
   🏭 PUBLIC API
========================= */

// ✅ Create Warehouse (NO JWT)
export const createWarehouse = async (data) => {
    try {
        const res = await PublicAPI.post("/warehouses/setup", data);
        return res.data;
    } catch (err) {
        throw err;
    }
};


/* =========================
   🔐 PRIVATE APIs
========================= */

// Get full layout
export const getWarehouseLayout = async (warehouseId) => {
    try {
        const res = await PrivateAPI.get(`/layouts/warehouse/${warehouseId}`);
        return res.data;
    } catch (err) {
        throw err;
    }
};

// Activate warehouse
export const activateWarehouse = async (id) => {
    try {
        await PrivateAPI.patch(`/warehouses/${id}/activate`);
    } catch (err) {
        throw err;
    }
};

// Deactivate warehouse
export const deactivateWarehouse = async (id) => {
    try {
        await PrivateAPI.delete(`/warehouses/${id}`);
    } catch (err) {
        throw err;
    }
};

// Update warehouse
export const updateWarehouse = async (id, data) => {
    try {
        const res = await PrivateAPI.put(`/warehouses/${id}`, data);
        return res.data;
    } catch (err) {
        throw err;
    }
};


/* =========================
   📦 LAYOUT APIs (PRIVATE)
========================= */

// Add Zone
export const addZone = async (data) => {
    try {
        await PrivateAPI.post(`/layouts/zone`, data);
    } catch (err) {
        throw err;
    }
};

// Add Aisle
export const addAisle = async (data) => {
    try {
        await PrivateAPI.post(`/layouts/aisle`, data);
    } catch (err) {
        throw err;
    }
};

// Add Bins
export const addBins = async (data) => {
    try {
        await PrivateAPI.post(`/layouts/storage_bin`, data);
    } catch (err) {
        throw err;
    }
};

// Get bins
export const getBinsByAisle = async (aisleId, page = 0, size = 10) => {
    try {
        const res = await PrivateAPI.get(
            `/layouts/aisle/${aisleId}/bins?page=${page}&size=${size}`
        );
        return res.data;
    } catch (err) {
        throw err;
    }
};


/* =========================
   🔄 STATUS APIs (PRIVATE)
========================= */

export const updateZoneStatus = async (zoneId, active) => {
    try {
        await PrivateAPI.patch(`/layouts/zone/${zoneId}/status?active=${active}`);
    } catch (err) {
        throw err;
    }
};

export const updateAisleStatus = async (aisleId, active) => {
    try {
        await PrivateAPI.patch(`/layouts/aisle/${aisleId}/status?active=${active}`);
    } catch (err) {
        throw err;
    }
};

export const updateBinStatus = async (binId, active) => {
    try {
        await PrivateAPI.patch(`/layouts/bin/${binId}/status?active=${active}`);
    } catch (err) {
        throw err;
    }
};