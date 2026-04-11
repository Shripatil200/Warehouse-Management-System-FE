import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import Snackbar from "../components/Snackbar";
import PasswordInput from "../components/PasswordInput";
import { emailPattern } from "../constants";
import { login } from "../services/authService";

export default function Login() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: "",
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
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

    const validate = (fieldValues = form) => {
        let temp = {};

        if (!fieldValues.email) {
            temp.email = "Email is required";
        } else if (!emailPattern.test(fieldValues.email)) {
            temp.email = "Invalid email format";
        }

        if (!fieldValues.password) {
            temp.password = "Password is required";
        } else if (fieldValues.password.length < 8) {
            temp.password = "Minimum 8 characters required";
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

        setTouched({ email: true, password: true });

        if (!validate()) return;

        try {
            setLoading(true);
            const res = await login(form);

            // ✅ FIXED HERE
            if (res?.token) {
                showSnackbar("Login Successful!", "success");

                setTimeout(() => {
                    navigate("/dashboard");
                }, 1500);
            }
        } catch (err) {
            showSnackbar(err.message || "Login failed", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h2>Login</h2>

                <form onSubmit={handleSubmit} style={styles.form}>

                    <input
                        type="email"
                        name="email"
                        placeholder="Email"
                        value={form.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        style={styles.input}
                    />
                    {touched.email && errors.email && (
                        <p style={styles.error}>{errors.email}</p>
                    )}

                    {/* ✅ Reusable PasswordInput */}
                    <PasswordInput
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Password"
                    />
                    {touched.password && errors.password && (
                        <p style={styles.error}>{errors.password}</p>
                    )}

                    <div style={styles.forgotContainer}>
                        <Link to="/forgot-password" style={styles.forgotLink}>
                            Forgot Password?
                        </Link>
                    </div>

                    <button type="submit" style={styles.button} disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>
            </div>

            <Snackbar {...snackbar} onClose={handleCloseSnackbar} />
        </div>
    );
}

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
    forgotContainer: {
        textAlign: "right",
    },
    forgotLink: {
        fontSize: "12px",
        color: "#2563eb",
        textDecoration: "none",
    },
};