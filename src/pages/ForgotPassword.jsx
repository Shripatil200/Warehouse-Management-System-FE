import { useState } from "react";
import { Link } from "react-router-dom";
import Snackbar from "../components/Snackbar";
import { emailPattern } from "../constants";
import { forgotPassword } from "../services/authService";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [touched, setTouched] = useState(false);
    const [loading, setLoading] = useState(false);

    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "success",
    });

    // ✅ Snackbar
    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ open: false, message: "", type: "success" });
    };

    // ✅ Validation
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

    // ✅ Handle Change
    const handleChange = (e) => {
        const value = e.target.value;
        setEmail(value);

        if (touched) {
            validate(value);
        }
    };

    // ✅ Handle Blur
    const handleBlur = () => {
        setTouched(true);
        validate(email);
    };

    // ✅ Submit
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
            <div style={styles.card}>
                <h2>Forgot Password</h2>

                <form onSubmit={handleSubmit} style={styles.form}>

                    {/* EMAIL */}
                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        style={styles.input}
                    />
                    {touched && error && (
                        <p style={styles.error}>{error}</p>
                    )}

                    <button type="submit" style={styles.button} disabled={loading}>
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>

                    {/* BACK TO LOGIN */}
                    <div style={styles.backToLogin}>
                        <Link to="/login" style={styles.link}>
                            Back to Login
                        </Link>
                    </div>
                </form>
            </div>

            {/* ✅ Snackbar */}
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
    input: {
        padding: "10px",
        borderRadius: "6px",
        border: "1px solid #ccc",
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
    backToLogin: {
        textAlign: "center",
        marginTop: "10px",
    },
    link: {
        fontSize: "13px",
        color: "#2563eb",
        textDecoration: "none",
    },
};