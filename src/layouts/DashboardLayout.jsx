import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { Outlet } from "react-router-dom";

export default function DashboardLayout() {
    const [collapsed, setCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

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

    return (
        <div style={styles.container}>
            {/* Sidebar */}
            <Sidebar
                collapsed={collapsed}
                setCollapsed={setCollapsed}
                isMobile={isMobile}
            />

            {/* Overlay (mobile only) */}
            {isMobile && !collapsed && (
                <div
                    style={styles.overlay}
                    onClick={() => setCollapsed(true)}
                />
            )}

            {/* Main */}
            <div
                style={{
                    ...styles.main,
                    marginLeft: isMobile
                        ? "0px"
                        : collapsed
                            ? "80px"
                            : "260px",
                }}
            >
                <Header
                    toggleSidebar={() => setCollapsed(prev => !prev)}
                    isMobile={isMobile}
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