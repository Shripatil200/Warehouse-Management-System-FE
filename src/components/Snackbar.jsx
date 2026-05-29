import { useEffect } from "react";
import { createPortal } from "react-dom";

export default function Snackbar({
    open,
    message,
    type = "success",
    onClose,
    duration = 4000,
}) {

    useEffect(() => {
        if (open) {
            const timer = setTimeout(() => {
                onClose(); // ✅ triggers redirect indirectly
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [open, duration, onClose]);

    if (!open) return null;

    return createPortal(
        <div style={{
            position: "fixed",
            top: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            background: type === "success" ? "#16a34a" : "#dc2626",
            color: "#fff",
            padding: "12px 20px",
            borderRadius: "6px",
            boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
            zIndex: 99999,
            minWidth: "250px",
            textAlign: "center",
        }}>
            {message}
        </div>,
        document.body
    );
}