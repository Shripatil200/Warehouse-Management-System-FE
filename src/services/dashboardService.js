import API from "./api";

export const getDashboardSummary = async () => {
    try {
        const res = await API.get("/dashboard/summary");
        return res.data;
    } catch (err) {
        throw new Error(err.message);
    }
};