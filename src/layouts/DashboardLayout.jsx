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

            // Only control mobile default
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
                            ? "70px"
                            : "240px",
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
        background: "#f4f6f8",
        overflowX: "hidden",
    },

    main: {
        flex: 1,
        transition: "margin 0.3s ease",
        width: "100%",
        overflowX: "hidden",
    },

    content: {
        padding: "14px",
        boxSizing: "border-box",
        width: "100%",
    },

    overlay: {
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.3)",
        zIndex: 999,
    },
};