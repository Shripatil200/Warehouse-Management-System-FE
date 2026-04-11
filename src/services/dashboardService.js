import { PrivateAPI } from "./api";

export const getDashboardSummary = async () => {
    try {
        const res = await PrivateAPI.get("/dashboard/summary");
        return res.data;
    } catch (err) {
        throw new Error(err.message);
    }
};