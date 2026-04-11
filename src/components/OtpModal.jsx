import { useEffect, useRef, useState } from "react";

export default function OtpModal({
    open,
    type,
    identifier,
    onClose,
    onVerify,
    onResend,
}) {
    const [otp, setOtp] = useState("");
    const [timer, setTimer] = useState(60);

    const intervalRef = useRef(null);

    /* ================= TIMER ================= */

    const startTimer = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }

        setTimer(60);

        intervalRef.current = setInterval(() => {
            setTimer((prev) => {
                if (prev <= 1) {
                    clearInterval(intervalRef.current);
                    intervalRef.current = null;
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    /* ================= EFFECT ================= */

    useEffect(() => {
        if (!open) return;

        setOtp("");
        startTimer();

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [open]);

    if (!open) return null;

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <h3 style={styles.title}>
                    Verify {type === "email" ? "Email" : "Contact"}
                </h3>

                <p style={styles.subtitle}>
                    OTP sent to {identifier}
                </p>

                <input
                    style={styles.input}
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                />

                {/* RESEND */}
                <div style={styles.resendWrapper}>
                    {timer > 0 ? (
                        <span style={styles.timerText}>
                            Resend in {timer}s
                        </span>
                    ) : (
                        <button
                            type="button"
                            style={styles.resendBtn}
                            onClick={() => {
                                onResend?.();   // ✅ SAFE FIX
                                startTimer();
                            }}
                        >
                            Resend OTP
                        </button>
                    )}
                </div>

                <div style={styles.buttonRow}>
                    <button
                        style={styles.verifyBtn}
                        onClick={() => {
                            if (!otp || !otp.trim()) return;
                            onVerify(otp.trim()); // ✅ trimmed OTP
                        }}
                    >
                        Submit
                    </button>

                    <button
                        style={styles.cancelBtn}
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ================= STYLES ================= */

const styles = {
    overlay: {
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
    },
    modal: {
        background: "#fff",
        padding: "24px",
        borderRadius: "14px",
        width: "320px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
    },
    title: {
        margin: 0,
        fontWeight: "600",
    },
    subtitle: {
        fontSize: "12px",
        color: "#666",
    },
    input: {
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid #ccc",
    },
    resendWrapper: {
        textAlign: "right",
        fontSize: "12px",
    },
    timerText: {
        color: "#888",
    },
    resendBtn: {
        background: "none",
        border: "none",
        color: "#2563eb",
        cursor: "pointer",
    },
    buttonRow: {
        display: "flex",
        gap: "10px",
    },
    verifyBtn: {
        flex: 1,
        padding: "10px",
        background: "#2563eb",
        color: "#fff",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
    },
    cancelBtn: {
        flex: 1,
        padding: "10px",
        background: "#ef4444",
        color: "#fff",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
    },
};