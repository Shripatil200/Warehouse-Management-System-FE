import { PrivateAPI } from "./api";

export const createOrder = (data) => PrivateAPI.post("/orders", data);

export const getOrders = (status) => PrivateAPI.get("/orders", { params: { status } });

export const getOrderById = (id) => PrivateAPI.get(`/orders/${id}`);

export const verifyAndPack = (data) => PrivateAPI.post("/orders/verify-pack", data);

export const updateOrderStatus = (id, status) => PrivateAPI.patch(`/orders/${id}/status`, null, { params: { status } });
