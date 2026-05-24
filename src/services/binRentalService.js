import { PrivateAPI } from "./api";

export const createBinRental = (data) => PrivateAPI.post("/bin-rentals", data);
export const getAllBinRentals = () => PrivateAPI.get("/bin-rentals");
export const getBinRentalsBySupplier = (supplierId) => PrivateAPI.get(`/bin-rentals/supplier/${supplierId}`);
export const closeBinRental = (rentalId) => PrivateAPI.put(`/bin-rentals/${rentalId}/close`);
export const generateBinRentalPayment = (rentalId, from, to) => 
    PrivateAPI.post(`/bin-rentals/${rentalId}/payments/generate`, null, { params: { from, to } });
export const markBinRentalPaymentPaid = (paymentId) => PrivateAPI.put(`/bin-rentals/payments/${paymentId}/mark-paid`);
