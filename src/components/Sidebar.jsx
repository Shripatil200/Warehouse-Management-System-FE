import { useNavigate, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Factory,
    Users,
    Package,
    ShoppingCart,
    Truck,
    Menu,
    Boxes
} from "lucide-react";

import { menuItems } from "../utils/menuConfig";

export default function Sidebar({ collapsed, setCollapsed, isMobile }) {
    const navigate = useNavigate();
    const location = useLocation();

    const menuWithIcons = [
        { ...menuItems[0], icon: <LayoutDashboard size={20} /> },
        { ...menuItems[1], icon: <Factory size={20} /> },
        { ...menuItems[2], icon: <Users size={20} /> },
        { ...menuItems[3], icon: <Package size={20} /> },
        { ...menuItems[4], icon: <ShoppingCart size={20} /> },
        { ...menuItems[5], icon: <Truck size={20} /> },
    ];

    return (
        <div
            className="glass-panel"
            style={{
                ...styles.sidebar,
                width: isMobile
                    ? "260px"
                    : collapsed
                        ? "80px"
                        : "260px",
                transform: isMobile
                    ? collapsed
                        ? "translateX(-100%)"
                        : "translateX(0)"
                    : "translateX(0)",
                borderRadius: isMobile ? "0 16px 16px 0" : "0",
                borderTop: "none",
                borderBottom: "none",
                borderLeft: "none",
            }}
        >
            {/* Header */}
            <div style={{...styles.header, justifyContent: collapsed && !isMobile ? "center" : "space-between"}}>
                <div style={{display: collapsed && !isMobile ? "none" : "flex", alignItems: "center", gap: "10px"}}>
                    <div style={styles.logoIcon}>
                        <Boxes size={22} color="var(--accent-primary)" />
                    </div>
                    <span style={styles.logoText}>WMS Pro</span>
                </div>

                {(!collapsed && !isMobile) && (
                    <button
                        onClick={() => setCollapsed(true)}
                        style={styles.toggleBtn}
                    >
                        <Menu size={20} />
                    </button>
                )}
                {(collapsed && !isMobile) && (
                    <button
                        onClick={() => setCollapsed(false)}
                        style={styles.toggleBtnCollapsed}
                    >
                        <Menu size={20} />
                    </button>
                )}
            </div>

            {/* Menu */}
            <div style={styles.menu}>
                {menuWithIcons.map((item) => {
                    const active = location.pathname.startsWith(item.path) || (location.pathname === "/dashboard" && item.path === "/dashboard/analysis");

                    return (
                        <div
                            key={item.path}
                            onClick={() => {
                                navigate(item.path);
                                if (isMobile) setCollapsed(true);
                            }}
                            style={{
                                ...styles.item,
                                background: active ? "var(--accent-gradient)" : "transparent",
                                color: active ? "#fff" : "var(--text-secondary)",
                                boxShadow: active ? "0 4px 15px rgba(59, 130, 246, 0.3)" : "none",
                                justifyContent: collapsed && !isMobile ? "center" : "flex-start",
                                padding: collapsed && !isMobile ? "14px" : "12px 16px",
                            }}
                            onMouseEnter={(e) => {
                                if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                            }}
                            onMouseLeave={(e) => {
                                if (!active) e.currentTarget.style.background = "transparent";
                            }}
                        >
                            <span style={{...styles.icon, color: active ? "#fff" : "inherit"}}>{item.icon}</span>

                            {(!collapsed || isMobile) && (
                                <span style={{fontWeight: active ? "600" : "500"}}>{item.label}</span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const styles = {
    sidebar: {
        height: "100vh",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        position: "fixed",
        left: 0,
        top: 0,
        display: "flex",
        flexDirection: "column",
        zIndex: 1000,
        background: "var(--bg-secondary)", // Solid fallback
    },

    header: {
        display: "flex",
        height: "70px",
        alignItems: "center",
        padding: "0 20px",
        borderBottom: "1px solid var(--glass-border)",
    },

    logoIcon: {
        background: "rgba(59, 130, 246, 0.1)",
        padding: "6px",
        borderRadius: "8px",
        display: "flex",
    },

    logoText: {
        fontSize: "18px",
        fontWeight: "700",
        color: "var(--text-primary)",
        letterSpacing: "0.5px",
    },

    toggleBtn: {
        background: "rgba(255,255,255,0.05)",
        border: "1px solid var(--glass-border)",
        color: "var(--text-secondary)",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "6px",
        borderRadius: "6px",
        transition: "all 0.2s",
    },

    toggleBtnCollapsed: {
        background: "transparent",
        border: "none",
        color: "var(--text-secondary)",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "6px",
    },

    menu: {
        padding: "20px 12px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
    },

    item: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        borderRadius: "10px",
        cursor: "pointer",
        transition: "all 0.2s ease",
    },

    icon: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
};