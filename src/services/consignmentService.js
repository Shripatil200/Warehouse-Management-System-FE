import { PrivateAPI } from "./api";

// Consignment Agreements
export const createConsignmentAgreement = (data) => PrivateAPI.post("/consignments", data);
export const getConsignmentAgreements = (params = {}) => PrivateAPI.get("/consignments", { params });
export const getConsignmentAgreementById = (id) => PrivateAPI.get(`/consignments/${id}`);
export const approveConsignmentAgreement = (id) => PrivateAPI.patch(`/consignments/${id}/approve`);
export const rejectConsignmentAgreement = (id) => PrivateAPI.patch(`/consignments/${id}/reject`);
export const terminateConsignmentAgreement = (id, notes = "") => 
    PrivateAPI.patch(`/consignments/${id}/terminate`, null, { params: { notes } });

// Consignment Settlements
export const triggerConsignmentSettlement = (data) => PrivateAPI.post("/consignments/settlements/trigger", data);
export const getSettlementsForAgreement = (agreementId) => PrivateAPI.get(`/consignments/${agreementId}/settlements`);
export const getConsignmentSettlements = (params = {}) => PrivateAPI.get("/consignments/settlements", { params });
export const approveConsignmentSettlement = (id, data = {}) => PrivateAPI.patch(`/consignments/settlements/${id}/approve`, data);
export const markConsignmentSettlementPaid = (id, data = {}) => PrivateAPI.patch(`/consignments/settlements/${id}/mark-paid`, data);
