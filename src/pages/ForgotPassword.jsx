import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import Snackbar from "../components/Snackbar";
import { emailPattern } from "../constants";
import { forgotPassword } from "../services/authService";

export default function ForgotPassword() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [touched, setTouched] = useState(false);
    const [loading, setLoading] = useState(false);

    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "success",
    });

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ open: false, message: "", type: "success" });
    };

    const validate = (value = email) => {
        if (!value) {
            setError("Email is required");
            return false;
        } else if (!emailPattern.test(value)) {
            setError("Invalid email format");
            return false;
        }
        setError("");
        return true;
    };

    const handleChange = (e) => {
        const value = e.target.value;
        setEmail(value);
        if (touched) {
            validate(value);
        }
    };

    const handleBlur = () => {
        setTouched(true);
        validate(email);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched(true);
        if (!validate()) return;

        try {
            setLoading(true);
            const res = await forgotPassword({ email });
            showSnackbar(res.message, "success");
            setEmail("");
            setTouched(false);
        } catch (err) {
            showSnackbar(err.message || "Failed to send reset link", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.blob1} className="animate-float"></div>
            <div style={styles.blob2} className="animate-float" style={{ ...styles.blob2, animationDelay: '1.5s' }}></div>

            <button 
                style={styles.backBtn}
                onClick={() => navigate('/login')}
            >
                <ArrowLeft size={20} /> Back to Login
            </button>

            <div className="glass-panel animate-fade-in" style={styles.card}>
                <div style={styles.iconWrapper}>
                    <Mail size={28} color="#f59e0b" />
                </div>

                <h2 style={styles.title}>Forgot Password</h2>
                <p style={styles.subtitle}>Enter your email and we'll send a reset link.</p>

                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Email Address</label>
                        <input
                            type="email"
                            placeholder="name@example.com"
                            value={email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className="input-field"
                        />
                        {touched && error && (
                            <p style={styles.error}>{error}</p>
                        )}
                    </div>

                    <button type="submit" className="btn-primary" style={styles.button} disabled={loading}>
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>
            </div>

            <Snackbar
                open={snackbar.open}
                message={snackbar.message}
                type={snackbar.type}
                onClose={handleCloseSnackbar}
            />
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
        padding: "20px",
    },
    blob1: {
        position: "absolute",
        top: "10%",
        left: "30%",
        width: "300px",
        height: "300px",
        background: "rgba(245, 158, 11, 0.2)",
        filter: "blur(80px)",
        borderRadius: "50%",
        zIndex: 0,
    },
    blob2: {
        position: "absolute",
        bottom: "10%",
        right: "30%",
        width: "250px",
        height: "250px",
        background: "rgba(59, 130, 246, 0.2)",
        filter: "blur(80px)",
        borderRadius: "50%",
        zIndex: 0,
    },
    backBtn: {
        position: "absolute",
        top: "30px",
        left: "30px",
        background: "transparent",
        border: "none",
        color: "var(--text-secondary)",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        cursor: "pointer",
        zIndex: 10,
        fontSize: "14px",
    },
    card: {
        width: "100%",
        maxWidth: "420px",
        padding: "40px",
        position: "relative",
        zIndex: 2,
    },
    iconWrapper: {
        width: "56px",
        height: "56px",
        borderRadius: "16px",
        background: "rgba(245, 158, 11, 0.1)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: "24px",
    },
    title: {
        fontSize: "26px",
        fontWeight: "700",
        marginBottom: "8px",
    },
    subtitle: {
        color: "var(--text-secondary)",
        marginBottom: "32px",
        fontSize: "15px",
    },
    form: {
        display: "flex",
        flexDirection: "column",
        gap: "20px",
    },
    inputGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "6px",
    },
    label: {
        fontSize: "14px",
        fontWeight: "500",
        color: "var(--text-primary)",
    },
    button: {
        marginTop: "8px",
        width: "100%",
        padding: "14px",
        fontSize: "16px",
    },
    error: {
        color: "var(--error)",
        fontSize: "12px",
        marginTop: "4px",
    },
};