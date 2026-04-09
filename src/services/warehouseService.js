import API from "./api";



// Create (Setup)
export const createWarehouse = async (data) => {
    try {
        const res = await API.post("/warehouses/setup", data);
        return res.data;
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Get full layout
export const getWarehouseLayout = async (warehouseId) => {
    try {
        const res = await API.get(`/layouts/warehouse/${warehouseId}`);
        return res.data;
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Activate warehouse
export const activateWarehouse = async (id) => {
    try {
        await API.patch(`/warehouses/${id}/activate`);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Deactivate warehouse
export const deactivateWarehouse = async (id) => {
    try {
        await API.delete(`/warehouses/${id}`);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Update warehouse
export const updateWarehouse = async (id, data) => {
    try {
        const res = await API.put(`/warehouses/${id}`, data);
        return res.data;
    } catch (err) {
        throw err.response?.data || err.message;
    }
};



// Add Zone
export const addZone = async (data) => {
    try {
        await API.post(`/layouts/zone`, data);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Add Aisle
export const addAisle = async (data) => {
    try {
        await API.post(`/layouts/aisle`, data);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Add Bins (bulk)
export const addBins = async (data) => {
    try {
        await API.post(`/layouts/storage_bin`, data);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Get bins (paginated)
export const getBinsByAisle = async (aisleId, page = 0, size = 10) => {
    try {
        const res = await API.get(
            `/layouts/aisle/${aisleId}/bins?page=${page}&size=${size}`
        );
        return res.data;
    } catch (err) {
        throw err.response?.data || err.message;
    }
};



// Zone active/inactive
export const updateZoneStatus = async (zoneId, active) => {
    try {
        await API.patch(`/layouts/zone/${zoneId}/status?active=${active}`);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Aisle active/inactive
export const updateAisleStatus = async (aisleId, active) => {
    try {
        await API.patch(`/layouts/aisle/${aisleId}/status?active=${active}`);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};

// Bin active/inactive
export const updateBinStatus = async (binId, active) => {
    try {
        await API.patch(`/layouts/bin/${binId}/status?active=${active}`);
    } catch (err) {
        throw err.response?.data || err.message;
    }
};