import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LogIn, ArrowLeft } from "lucide-react";

import Snackbar from "../components/Snackbar";
import PasswordInput from "../components/PasswordInput";
import { emailPattern } from "../constants";
import { login } from "../services/authService";
import { loginSupplier } from "../services/supplierService";

export default function Login() {
    const navigate = useNavigate();

    const [loginType, setLoginType] = useState("STAFF");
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
            const res = loginType === "STAFF" ? await login(form) : await loginSupplier(form);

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
            {/* Background elements */}
            <div style={styles.blob1} className="animate-float"></div>
            <div style={styles.blob2} className="animate-float" style={{ ...styles.blob2, animationDelay: '2s' }}></div>

            <button 
                style={styles.backBtn}
                onClick={() => navigate('/')}
            >
                <ArrowLeft size={20} /> Back home
            </button>

            <div className="glass-panel animate-fade-in" style={styles.card}>
                <div style={styles.iconWrapper}>
                    <LogIn size={28} color="var(--accent-primary)" />
                </div>
                
                <h2 style={styles.title}>Welcome Back</h2>
                <p style={styles.subtitle}>Enter your credentials to access your portal.</p>

                <div style={styles.toggleContainer}>
                    <button
                        type="button"
                        style={{
                            ...styles.toggleBtn,
                            background: loginType === "STAFF" ? "var(--accent-gradient)" : "transparent",
                            color: loginType === "STAFF" ? "#fff" : "var(--text-secondary)",
                            boxShadow: loginType === "STAFF" ? "0 4px 15px rgba(59, 130, 246, 0.3)" : "none",
                        }}
                        onClick={() => setLoginType("STAFF")}
                    >
                        Warehouse Staff
                    </button>
                    <button
                        type="button"
                        style={{
                            ...styles.toggleBtn,
                            background: loginType === "SUPPLIER" ? "var(--accent-gradient)" : "transparent",
                            color: loginType === "SUPPLIER" ? "#fff" : "var(--text-secondary)",
                            boxShadow: loginType === "SUPPLIER" ? "0 4px 15px rgba(59, 130, 246, 0.3)" : "none",
                        }}
                        onClick={() => setLoginType("SUPPLIER")}
                    >
                        Supplier
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Email Address</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="name@example.com"
                            value={form.email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className="input-field"
                        />
                        {touched.email && errors.email && (
                            <p style={styles.error}>{errors.email}</p>
                        )}
                    </div>

                    <div style={styles.inputGroup}>
                        <div style={styles.passwordHeader}>
                            <label style={styles.label}>Password</label>
                            <Link to="/forgot-password" style={styles.forgotLink}>
                                Forgot Password?
                            </Link>
                        </div>
                        {/* We use a standard input here instead of PasswordInput to maintain the design easily, or wrap it. 
                            Let's keep PasswordInput but style it if it supports className. We'll pass className="input-field". */}
                        <div style={styles.passwordWrapper}>
                           <PasswordInput
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                placeholder="••••••••"
                                className="input-field"
                            />
                        </div>
                        {touched.password && errors.password && (
                            <p style={styles.error}>{errors.password}</p>
                        )}
                    </div>

                    <button type="submit" className="btn-primary" style={styles.button} disabled={loading}>
                        {loading ? "Authenticating..." : "Sign In"}
                    </button>
                </form>

                <div style={styles.footer}>
                    {loginType === "STAFF" ? (
                        <>Don't have an account? <Link to="/create-warehouse" style={styles.link}>Create Warehouse</Link></>
                    ) : (
                        <>Want to supply consignment? <Link to="/supplier-register" style={styles.link}>Register as Supplier</Link></>
                    )}
                </div>
            </div>

            <Snackbar {...snackbar} onClose={handleCloseSnackbar} />
        </div>
    );
}

const styles = {
    toggleContainer: {
        display: "flex",
        background: "rgba(15, 23, 42, 0.4)",
        borderRadius: "8px",
        padding: "4px",
        marginBottom: "24px",
        border: "1px solid var(--glass-border)",
    },
    toggleBtn: {
        flex: 1,
        border: "none",
        padding: "10px",
        borderRadius: "6px",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "all 0.3s ease",
    },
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
        left: "20%",
        width: "300px",
        height: "300px",
        background: "var(--accent-gradient)",
        filter: "blur(80px)",
        opacity: 0.2,
        borderRadius: "50%",
        zIndex: 0,
    },
    blob2: {
        position: "absolute",
        bottom: "20%",
        right: "20%",
        width: "250px",
        height: "250px",
        background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
        filter: "blur(80px)",
        opacity: 0.2,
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
        background: "rgba(59, 130, 246, 0.1)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: "24px",
    },
    title: {
        fontSize: "28px",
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
    passwordHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
    },
    label: {
        fontSize: "14px",
        fontWeight: "500",
        color: "var(--text-primary)",
    },
    passwordWrapper: {
        // Since PasswordInput might have its own wrapper, we just let it render inside
    },
    button: {
        marginTop: "10px",
        width: "100%",
        padding: "14px",
        fontSize: "16px",
    },
    error: {
        color: "var(--error)",
        fontSize: "12px",
        marginTop: "4px",
    },
    forgotLink: {
        fontSize: "13px",
        color: "var(--accent-primary)",
        textDecoration: "none",
        fontWeight: "500",
    },
    footer: {
        marginTop: "32px",
        textAlign: "center",
        fontSize: "14px",
        color: "var(--text-secondary)",
    },
    link: {
        color: "var(--accent-primary)",
        textDecoration: "none",
        fontWeight: "600",
        marginLeft: "4px",
    }
};