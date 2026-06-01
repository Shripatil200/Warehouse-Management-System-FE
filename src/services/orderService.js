import { PrivateAPI } from "./api";

export const createOrder = (data) => PrivateAPI.post("/orders", data);

export const getOrders = (params = {}) => PrivateAPI.get("/orders", { params });

export const getOrderById = (id) => PrivateAPI.get(`/orders/${id}`);

export const verifyAndPack = (data) => PrivateAPI.post("/orders/verify-pack", data);

export const updateOrderStatus = (id, status) => PrivateAPI.patch(`/orders/${id}/status`, null, { params: { status } });

export const recordShippingScan = (id, scannedBinCode) => PrivateAPI.post(`/orders/${id}/shipping-scan`, null, { params: { scannedBinCode } });
