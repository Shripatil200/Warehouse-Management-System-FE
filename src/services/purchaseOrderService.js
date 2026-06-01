import { PrivateAPI } from "./api";

export const createPurchaseOrder = (data) => PrivateAPI.post("/purchase-orders", data);

export const getPurchaseOrders = (params = {}) => PrivateAPI.get("/purchase-orders", { params });

export const getPurchaseOrderById = (id) => PrivateAPI.get(`/purchase-orders/${id}`);

export const markPoAsArrived = (id) => PrivateAPI.post(`/purchase-orders/${id}/arrive`);
