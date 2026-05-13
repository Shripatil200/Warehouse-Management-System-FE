import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";

import Snackbar from "../components/Snackbar";
import PasswordInput from "../components/PasswordInput";
import { resetPassword } from "../services/authService";

export default function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    const [form, setForm] = useState({
        newPassword: "",
        confirmPassword: "",
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [loading, setLoading] = useState(false);

    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "success",
    });

    const [redirectAfterClose, setRedirectAfterClose] = useState(false);

    const showSnackbar = (msg, type = "success", redirect = false) => {
        setSnackbar({ open: true, message: msg, type });
        setRedirectAfterClose(redirect);
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ open: false, message: "", type: "success" });
        if (redirectAfterClose) {
            navigate("/login");
        }
    };

    const validate = (values = form) => {
        let temp = {};
        if (!values.newPassword) {
            temp.newPassword = "Password is required";
        } else if (values.newPassword.length < 8) {
            temp.newPassword = "Minimum 8 characters required";
        }

        if (!values.confirmPassword) {
            temp.confirmPassword = "Confirm password is required";
        } else if (values.confirmPassword !== values.newPassword) {
            temp.confirmPassword = "Passwords do not match";
        }

        setErrors(temp);
        return Object.keys(temp).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
        if (touched[name]) {
            validate({ ...form, [name]: value });
        }
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched({ ...touched, [name]: true });
        validate(form);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched({ newPassword: true, confirmPassword: true });
        if (!validate()) return;

        if (!token) {
            showSnackbar("Invalid or missing token", "error");
            return;
        }

        try {
            setLoading(true);
            const res = await resetPassword({ token, newPassword: form.newPassword });
            showSnackbar(res.message || "Password reset successful", "success", true);
            setForm({ newPassword: "", confirmPassword: "" });
            setErrors({});
            setTouched({});
        } catch (err) {
            showSnackbar(err.message || "Reset failed", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.blob1} className="animate-float"></div>
            <div style={styles.blob2} className="animate-float" style={{ ...styles.blob2, animationDelay: '2.5s' }}></div>

            <div className="glass-panel animate-fade-in" style={styles.card}>
                <div style={styles.iconWrapper}>
                    <KeyRound size={28} color="#8b5cf6" />
                </div>

                <h2 style={styles.title}>Secure Reset</h2>
                <p style={styles.subtitle}>Create a strong new password for your account.</p>

                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>New Password</label>
                        <PasswordInput
                            name="newPassword"
                            value={form.newPassword}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="••••••••"
                            className="input-field"
                        />
                        {touched.newPassword && errors.newPassword && (
                            <p style={styles.error}>{errors.newPassword}</p>
                        )}
                    </div>

                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Confirm Password</label>
                        <PasswordInput
                            name="confirmPassword"
                            value={form.confirmPassword}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="••••••••"
                            className="input-field"
                        />
                        {touched.confirmPassword && errors.confirmPassword && (
                            <p style={styles.error}>{errors.confirmPassword}</p>
                        )}
                    </div>

                    <button type="submit" className="btn-primary" style={styles.button} disabled={loading}>
                        {loading ? "Resetting..." : "Reset Password"}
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
        top: "20%",
        right: "20%",
        width: "300px",
        height: "300px",
        background: "rgba(139, 92, 246, 0.2)",
        filter: "blur(80px)",
        borderRadius: "50%",
        zIndex: 0,
    },
    blob2: {
        position: "absolute",
        bottom: "10%",
        left: "20%",
        width: "250px",
        height: "250px",
        background: "rgba(16, 185, 129, 0.2)",
        filter: "blur(80px)",
        borderRadius: "50%",
        zIndex: 0,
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
        background: "rgba(139, 92, 246, 0.1)",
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