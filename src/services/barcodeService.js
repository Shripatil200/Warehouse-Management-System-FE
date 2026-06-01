import { PrivateAPI } from "./api";

/**
 * Fetches the 1D barcode image for a specific product SKU from the backend.
 * The request is made as a 'blob' response type so the JWT token is passed securely in headers,
 * and then converted into a local object URL suitable for <img> tags.
 * 
 * @param {string} sku - Product SKU code
 * @returns {Promise<string>} Local Object URL of the barcode image
 */
export const getProductBarcodeUrl = async (sku) => {
    try {
        const response = await PrivateAPI.get(`/barcode/product/${sku}`, {
            responseType: "blob",
        });
        
        // The api.js interceptor returns { success: true, data: res.data }
        // where res.data is the binary Blob.
        const blob = response.data;
        if (!blob) {
            throw new Error("No barcode image blob returned from server");
        }
        
        return URL.createObjectURL(blob);
    } catch (err) {
        console.error(`Failed to fetch barcode for SKU: ${sku}`, err);
        throw err;
    }
};
