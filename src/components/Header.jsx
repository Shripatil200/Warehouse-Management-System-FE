import { useNavigate, useLocation } from "react-router-dom";
import { menuItems } from "../utils/menuConfig";

export default function Header({ toggleSidebar, isMobile }) {
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/login");
    };

    // ✅ dynamic title from shared config
    const getTitle = () => {
        const current = menuItems.find(item =>
            location.pathname.startsWith(item.path)
        );

        return current ? current.label : "Dashboard";
    };

    return (
        <div style={styles.header}>
            {/* LEFT SIDE */}
            <div style={styles.left}>
                {isMobile && (
                    <button onClick={toggleSidebar} style={styles.menuBtn}>
                        ☰
                    </button>
                )}

                <h3 style={{ margin: 0 }}>{getTitle()}</h3>
            </div>

            {/* RIGHT SIDE */}
            <button onClick={handleLogout} style={styles.logoutBtn}>
                Logout
            </button>
        </div>
    );
}

const styles = {
    header: {
        height: "60px",
        background: "#fff",
        borderBottom: "1px solid #eee",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 20px",
    },

    left: {
        display: "flex",
        alignItems: "center",
        gap: "15px",
    },

    menuBtn: {
        fontSize: "20px",
        background: "none",
        border: "none",
        cursor: "pointer",
    },

    logoutBtn: {
        padding: "8px 14px",
        background: "#dc2626",
        color: "#fff",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
    },
};