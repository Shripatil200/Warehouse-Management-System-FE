import { PrivateAPI } from "./api";

export const addCatalogueProduct = (data) => PrivateAPI.post("/supplier-catalogue", data);
export const updateCatalogueProduct = (id, data) => PrivateAPI.put(`/supplier-catalogue/${id}`, data);
export const deactivateCatalogueProduct = (id) => PrivateAPI.delete(`/supplier-catalogue/${id}`);
export const getMyCatalogue = () => PrivateAPI.get("/supplier-catalogue/mine");
export const getOffersForProduct = (productMasterId) => PrivateAPI.get(`/supplier-catalogue/product-master/${productMasterId}`);
