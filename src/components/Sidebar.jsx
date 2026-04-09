import { useNavigate, useLocation } from "react-router-dom";
import {
    FaChartBar,
    FaWarehouse,
    FaUsers,
    FaBoxes,
    FaShoppingCart,
    FaTruck
} from "react-icons/fa";

import { menuItems } from "../utils/menuConfig";

export default function Sidebar({ collapsed, setCollapsed, isMobile }) {
    const navigate = useNavigate();
    const location = useLocation();

    // ✅ attach icons here (UI unchanged)
    const menuWithIcons = [
        { ...menuItems[0], icon: <FaChartBar /> },
        { ...menuItems[1], icon: <FaWarehouse /> },
        { ...menuItems[2], icon: <FaUsers /> },
        { ...menuItems[3], icon: <FaBoxes /> },
        { ...menuItems[4], icon: <FaShoppingCart /> },
        { ...menuItems[5], icon: <FaTruck /> },
    ];

    return (
        <div
            style={{
                ...styles.sidebar,
                width: isMobile
                    ? "240px"
                    : collapsed
                        ? "70px"
                        : "240px",

                transform: isMobile
                    ? collapsed
                        ? "translateX(-100%)"
                        : "translateX(0)"
                    : "translateX(0)",
            }}
        >
            {/* Header */}
            <div style={styles.header}>
                {!collapsed && <span>WMS</span>}

                {!isMobile && (
                    <button
                        onClick={() => setCollapsed(prev => !prev)}
                        style={styles.toggleBtn}
                    >
                        ☰
                    </button>
                )}
            </div>

            {/* Menu */}
            <div style={styles.menu}>
                {menuWithIcons.map((item) => {
                    const active = location.pathname.startsWith(item.path);

                    return (
                        <div
                            key={item.path}
                            onClick={() => {
                                navigate(item.path);
                                if (isMobile) setCollapsed(true);
                            }}
                            style={{
                                ...styles.item,
                                background: active ? "#2563eb" : "transparent",
                                color: active ? "#fff" : "#333",
                                justifyContent:
                                    collapsed && !isMobile
                                        ? "center"
                                        : "flex-start",
                            }}
                        >
                            <span style={styles.icon}>{item.icon}</span>

                            {(!collapsed || isMobile) && (
                                <span>{item.label}</span>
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
        background: "#fff",
        borderRight: "1px solid #eee",
        transition: "all 0.3s ease",
        position: "fixed",
        left: 0,
        top: 0,
        display: "flex",
        flexDirection: "column",
        zIndex: 1000,
    },

    header: {
        display: "flex",
        height: "30px",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "15px",
        borderBottom: "1px solid #eee",
        fontWeight: "600",
    },

    toggleBtn: {
        background: "none",
        border: "none",
        fontSize: "18px",
        cursor: "pointer",
    },

    menu: {
        padding: "10px",
    },

    item: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "12px",
        borderRadius: "8px",
        cursor: "pointer",
        marginBottom: "10px",
        transition: "0.2s",
    },

    icon: {
        fontSize: "18px",
    },
};