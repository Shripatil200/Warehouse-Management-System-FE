import { PrivateAPI } from "./api";

export const createProductMaster = (data) => PrivateAPI.post("/product-master", data);
export const updateProductMaster = (id, data) => PrivateAPI.put(`/product-master/${id}`, data);
export const getProductMasterById = (id) => PrivateAPI.get(`/product-master/${id}`);
export const searchProductMaster = (params = {}) => PrivateAPI.get("/product-master/search", { params });
