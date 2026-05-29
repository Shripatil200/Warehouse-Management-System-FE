import { PrivateAPI } from "./api";

export const createPurchaseOrder = (data) => PrivateAPI.post("/purchase-orders", data);

export const getPurchaseOrders = (status) => PrivateAPI.get("/purchase-orders", { params: { status } });

export const getPurchaseOrderById = (id) => PrivateAPI.get(`/purchase-orders/${id}`);

export const markPoAsArrived = (id) => PrivateAPI.post(`/purchase-orders/${id}/arrive`);
