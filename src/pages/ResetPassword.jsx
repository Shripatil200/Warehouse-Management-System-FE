import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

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

    // ✅ Snackbar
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

    // ✅ Validation
    const validate = (values = form) => {
        let temp = {};

        if (!values.newPassword) {
            temp.newPassword = "Password is required";
        } else if (values.newPassword.length < 6) {
            temp.newPassword = "Minimum 6 characters required";
        }

        if (!values.confirmPassword) {
            temp.confirmPassword = "Confirm password is required";
        } else if (values.confirmPassword !== values.newPassword) {
            temp.confirmPassword = "Passwords do not match";
        }

        setErrors(temp);
        return Object.keys(temp).length === 0;
    };

    // ✅ Handle change
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm({ ...form, [name]: value });

        if (touched[name]) {
            validate({ ...form, [name]: value });
        }
    };

    // ✅ Handle blur
    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched({ ...touched, [name]: true });
        validate(form);
    };

    // ✅ Submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        setTouched({
            newPassword: true,
            confirmPassword: true,
        });

        if (!validate()) return;

        if (!token) {
            showSnackbar("Invalid or missing token", "error");
            return;
        }

        try {
            setLoading(true);

            const res = await resetPassword({
                token,
                newPassword: form.newPassword,
            });

            showSnackbar(
                res.message || "Password reset successful",
                "success",
                true
            );

            setForm({
                newPassword: "",
                confirmPassword: "",
            });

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
            <div style={styles.card}>
                <h2>Reset Password</h2>

                <form onSubmit={handleSubmit} style={styles.form}>

                    {/* NEW PASSWORD */}
                    <PasswordInput
                        name="newPassword"
                        value={form.newPassword}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="New Password"
                    />
                    {touched.newPassword && errors.newPassword && (
                        <p style={styles.error}>{errors.newPassword}</p>
                    )}

                    {/* CONFIRM PASSWORD */}
                    <PasswordInput
                        name="confirmPassword"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Confirm Password"
                    />
                    {touched.confirmPassword && errors.confirmPassword && (
                        <p style={styles.error}>{errors.confirmPassword}</p>
                    )}

                    <button type="submit" style={styles.button} disabled={loading}>
                        {loading ? "Resetting..." : "Reset Password"}
                    </button>
                </form>
            </div>

            {/* Snackbar */}
            <Snackbar
                open={snackbar.open}
                message={snackbar.message}
                type={snackbar.type}
                onClose={handleCloseSnackbar}
            />
        </div>
    );
}

// 🎨 STYLES
const styles = {
    container: {
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f4f6f8",
    },
    card: {
        background: "#fff",
        padding: "30px",
        borderRadius: "10px",
        width: "350px",
        boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
    },
    form: {
        display: "flex",
        flexDirection: "column",
        gap: "12px",
    },
    button: {
        padding: "12px",
        background: "#2563eb",
        color: "#fff",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
    },
    error: {
        color: "red",
        fontSize: "12px",
    },
};