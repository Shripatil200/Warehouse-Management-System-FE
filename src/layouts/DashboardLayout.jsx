import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { getMenuItemsByRole } from "../utils/menuConfig";

export default function DashboardLayout() {
    const [collapsed, setCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const location = useLocation();
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const role = user.role || "EMPLOYEE";

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);

            if (mobile) {
                setCollapsed(true);
            }
        };

        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    useEffect(() => {
        if (!role) return;
        const currentPath = location.pathname;

        // Default path routing
        if (currentPath === "/dashboard" || currentPath === "/dashboard/") {
            if (role === "OPERATOR") {
                navigate("/dashboard/operator-console", { replace: true });
            } else if (role === "SUPPLIER") {
                navigate("/dashboard/catalog", { replace: true });
            } else {
                navigate("/dashboard/analysis", { replace: true });
            }
            return;
        }

        // Validate allowed routes
        const menuItems = getMenuItemsByRole(role);
        const allowedPaths = menuItems.map(item => item.path);

        // If the path is not in their allowed paths, block/redirect them!
        const isAllowed = allowedPaths.some(path => currentPath.startsWith(path));
        if (!isAllowed) {
            if (role === "OPERATOR") {
                navigate("/dashboard/operator-console", { replace: true });
            } else if (role === "SUPPLIER") {
                navigate("/dashboard/catalog", { replace: true });
            } else {
                navigate("/dashboard/analysis", { replace: true });
            }
        }
    }, [location.pathname, role, navigate]);

    return (
        <div style={styles.container}>
            {/* Sidebar */}
            {role !== "OPERATOR" && (
                <Sidebar
                    collapsed={collapsed}
                    setCollapsed={setCollapsed}
                    isMobile={isMobile}
                />
            )}

            {/* Overlay (mobile only) */}
            {isMobile && !collapsed && role !== "OPERATOR" && (
                <div
                    style={styles.overlay}
                    onClick={() => setCollapsed(true)}
                />
            )}

            {/* Main */}
            <div
                style={{
                    ...styles.main,
                    marginLeft: role === "OPERATOR"
                        ? "0px"
                        : isMobile
                            ? "0px"
                            : collapsed
                                ? "80px"
                                : "260px",
                }}
            >
                <Header
                    toggleSidebar={() => setCollapsed(prev => !prev)}
                    isMobile={isMobile}
                    hideToggle={role === "OPERATOR"}
                />

                <div style={styles.content}>
                    <Outlet />
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: {
        display: "flex",
        minHeight: "100vh",
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
        overflowX: "hidden",
    },

    main: {
        flex: 1,
        transition: "margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
    },

    content: {
        padding: "24px",
        boxSizing: "border-box",
        width: "100%",
        flex: 1,
        overflowY: "auto",
        position: "relative",
        zIndex: 1,
    },

    overlay: {
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(15, 23, 42, 0.7)",
        backdropFilter: "blur(4px)",
        zIndex: 999,
        transition: "opacity 0.3s ease",
    },
};