import { useNavigate, useLocation } from "react-router-dom";
import { LogOut, Menu, Bell } from "lucide-react";
import { menuItems } from "../utils/menuConfig";

export default function Header({ toggleSidebar, isMobile }) {
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/login");
    };

    const getTitle = () => {
        const current = menuItems.find(item =>
            location.pathname.startsWith(item.path)
        );
        return current ? current.label : "Dashboard";
    };

    return (
        <div style={styles.header} className="glass-panel">
            {/* LEFT SIDE */}
            <div style={styles.left}>
                {isMobile && (
                    <button onClick={toggleSidebar} style={styles.menuBtn}>
                        <Menu size={24} color="var(--text-primary)" />
                    </button>
                )}
                <div>
                    <h3 style={styles.title}>{getTitle()}</h3>
                    {/* Optional subtitle based on path could go here */}
                </div>
            </div>

            {/* RIGHT SIDE */}
            <div style={styles.right}>
                <button style={styles.iconBtn}>
                    <Bell size={20} color="var(--text-secondary)" />
                    <span style={styles.badge}></span>
                </button>
                
                <div style={styles.divider}></div>
                
                <button onClick={handleLogout} className="btn-secondary" style={styles.logoutBtn}>
                    <LogOut size={18} />
                    {!isMobile && <span>Logout</span>}
                </button>
            </div>
        </div>
    );
}

const styles = {
    header: {
        height: "70px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        borderRadius: "0",
        borderTop: "none",
        borderRight: "none",
        borderLeft: "none",
        borderBottom: "1px solid var(--glass-border)",
        background: "var(--glass-bg)",
        position: "sticky",
        top: 0,
        zIndex: 10,
    },

    left: {
        display: "flex",
        alignItems: "center",
        gap: "16px",
    },

    menuBtn: {
        background: "transparent",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "4px",
        borderRadius: "6px",
    },

    title: {
        margin: 0,
        fontSize: "20px",
        fontWeight: "600",
        letterSpacing: "0.5px",
    },

    right: {
        display: "flex",
        alignItems: "center",
        gap: "16px",
    },

    iconBtn: {
        background: "rgba(255,255,255,0.05)",
        border: "1px solid var(--glass-border)",
        cursor: "pointer",
        width: "40px",
        height: "40px",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        transition: "all 0.2s",
    },

    badge: {
        position: "absolute",
        top: "10px",
        right: "10px",
        width: "8px",
        height: "8px",
        background: "var(--error)",
        borderRadius: "50%",
        border: "2px solid var(--bg-secondary)",
    },

    divider: {
        width: "1px",
        height: "24px",
        background: "var(--glass-border)",
    },

    logoutBtn: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "8px 16px",
        color: "var(--error)",
        borderColor: "rgba(239, 68, 68, 0.2)",
    },
};