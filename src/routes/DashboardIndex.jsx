import { Navigate } from "react-router-dom";

export default function DashboardIndex() {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user.role === "OPERATOR"
        ? <Navigate to="/dashboard/operator-console" replace />
        : <Navigate to="/dashboard/analysis" replace />;
}
