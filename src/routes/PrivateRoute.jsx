import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../services/authService";

export default function PrivateRoute({ children, allowedRoles }) {
    if (!isAuthenticated()) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles) {
        const user = JSON.parse(localStorage.getItem("user") || "{}");
        const role = user.role || "OPERATOR";
        
        if (!allowedRoles.includes(role)) {
            return role === "OPERATOR"
                ? <Navigate to="/dashboard/operator-console" replace />
                : <Navigate to="/dashboard/analysis" replace />;
        }
    }

    return children;
}