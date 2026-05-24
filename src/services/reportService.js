import { PrivateAPI } from "./api";

// Profit Reports
export const getWeeklyProfit = (year) => PrivateAPI.get("/reports/profit/weekly", { params: { year } });
export const getMonthlyProfit = (year) => PrivateAPI.get("/reports/profit/monthly", { params: { year } });
export const getYearlyProfit = () => PrivateAPI.get("/reports/profit/yearly");
export const getTopProductsProfit = (year, month) => PrivateAPI.get("/reports/profit/summary", { params: { year, month } });

// Supplier Revenue Reports
export const getSupplierRevenueReport = (from, to) => PrivateAPI.get("/reports/supplier-revenue", { params: { from, to } });
export const getSupplierRevenueReportById = (id, from, to) => PrivateAPI.get(`/reports/supplier-revenue/${id}`, { params: { from, to } });

// Scanning Audits
export const getBarcodeAuditsReport = (params = {}) => PrivateAPI.get("/inventory-reports/barcode-audits", { params });

// Finance Performance for a Product
export const getProductFinanceReport = (productId, params = {}) => PrivateAPI.get(`/inventory-reports/products/${productId}/finance`, { params });
