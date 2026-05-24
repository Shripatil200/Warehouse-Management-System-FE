import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Truck, ArrowLeft } from "lucide-react";

import Snackbar from "../components/Snackbar";
import PasswordInput from "../components/PasswordInput";
import { emailPattern } from "../constants";
import { registerSupplier } from "../services/supplierService";

export default function SupplierRegister() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        contactNumber: "",
        password: "",
        companyName: "",
        gstNumber: "",
        address: "",
        website: ""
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

        if ("name" in fieldValues) {
            temp.name = fieldValues.name ? "" : "Full name is required";
        }
        if ("email" in fieldValues) {
            if (!fieldValues.email) {
                temp.email = "Email is required";
            } else if (!emailPattern.test(fieldValues.email)) {
                temp.email = "Invalid email format";
            }
        }
        if ("contactNumber" in fieldValues) {
            if (!fieldValues.contactNumber) {
                temp.contactNumber = "Contact number is required";
            } else if (!/^[0-9]{10}$/.test(fieldValues.contactNumber)) {
                temp.contactNumber = "Contact number must be exactly 10 digits";
            }
        }
        if ("password" in fieldValues) {
            if (!fieldValues.password) {
                temp.password = "Password is required";
            } else if (fieldValues.password.length < 8) {
                temp.password = "Minimum 8 characters required";
            }
        }
        if ("companyName" in fieldValues) {
            temp.companyName = fieldValues.companyName ? "" : "Company name is required";
        }

        const filteredErrors = Object.fromEntries(
            Object.entries(temp).filter(([_, v]) => v !== "")
        );

        setErrors(filteredErrors);
        return Object.keys(filteredErrors).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        let cleanValue = value;
        if (name === "contactNumber") {
            cleanValue = value.replace(/\D/g, "").slice(0, 10);
        }
        setForm({ ...form, [name]: cleanValue });

        if (touched[name]) {
            validate({ ...form, [name]: cleanValue });
        }
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched({ ...touched, [name]: true });
        validate(form);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Touch all fields
        const allTouched = Object.keys(form).reduce((acc, key) => ({ ...acc, [key]: true }), {});
        setTouched(allTouched);

        if (!validate(form)) return;

        try {
            setLoading(true);
            await registerSupplier(form);
            showSnackbar("Supplier registration successful!", "success");

            setTimeout(() => {
                navigate("/login");
            }, 1800);
        } catch (err) {
            showSnackbar(err.message || "Registration failed", "error");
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
                    <Truck size={28} color="var(--accent-primary)" />
                </div>
                
                <h2 style={styles.title}>Supplier Registration</h2>
                <p style={styles.subtitle}>Register your business to begin supply consignments.</p>

                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.row}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Full Name</label>
                            <input
                                type="text"
                                name="name"
                                placeholder="Contact person name"
                                value={form.name}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className="input-field"
                            />
                            {touched.name && errors.name && (
                                <p style={styles.error}>{errors.name}</p>
                            )}
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Company Name</label>
                            <input
                                type="text"
                                name="companyName"
                                placeholder="e.g. Acme Supplies Ltd"
                                value={form.companyName}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className="input-field"
                            />
                            {touched.companyName && errors.companyName && (
                                <p style={styles.error}>{errors.companyName}</p>
                            )}
                        </div>
                    </div>

                    <div style={styles.row}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Email Address</label>
                            <input
                                type="email"
                                name="email"
                                placeholder="name@company.com"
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
                            <label style={styles.label}>Contact Number</label>
                            <input
                                type="text"
                                name="contactNumber"
                                placeholder="10-digit mobile"
                                value={form.contactNumber}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className="input-field"
                            />
                            {touched.contactNumber && errors.contactNumber && (
                                <p style={styles.error}>{errors.contactNumber}</p>
                            )}
                        </div>
                    </div>

                    <div style={styles.row}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>GST Number (Optional)</label>
                            <input
                                type="text"
                                name="gstNumber"
                                placeholder="15-digit GSTIN"
                                value={form.gstNumber}
                                onChange={handleChange}
                                className="input-field"
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Website (Optional)</label>
                            <input
                                type="text"
                                name="website"
                                placeholder="https://example.com"
                                value={form.website}
                                onChange={handleChange}
                                className="input-field"
                            />
                        </div>
                    </div>

                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Physical Address</label>
                        <input
                            type="text"
                            name="address"
                            placeholder="Registered business address"
                            value={form.address}
                            onChange={handleChange}
                            className="input-field"
                        />
                    </div>

                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Create Password</label>
                        <PasswordInput
                            name="password"
                            value={form.password}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="At least 8 characters"
                            className="input-field"
                        />
                        {touched.password && errors.password && (
                            <p style={styles.error}>{errors.password}</p>
                        )}
                    </div>

                    <button type="submit" className="btn-primary" style={styles.button} disabled={loading}>
                        {loading ? "Registering..." : "Submit Registration"}
                    </button>
                </form>

                <div style={styles.footer}>
                    Already have an account? <Link to="/login" style={styles.link}>Sign In</Link>
                </div>
            </div>

            <Snackbar {...snackbar} onClose={handleCloseSnackbar} />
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
        padding: "40px 20px",
    },
    blob1: {
        position: "absolute",
        top: "10%",
        left: "15%",
        width: "350px",
        height: "350px",
        background: "var(--accent-gradient)",
        filter: "blur(100px)",
        opacity: 0.15,
        borderRadius: "50%",
        zIndex: 0,
    },
    blob2: {
        position: "absolute",
        bottom: "10%",
        right: "15%",
        width: "300px",
        height: "300px",
        background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
        filter: "blur(100px)",
        opacity: 0.15,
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
        maxWidth: "640px",
        padding: "40px",
        position: "relative",
        zIndex: 2,
    },
    iconWrapper: {
        width: "56px",
        height: "56px",
        borderRadius: "16px",
        background: "rgba(16, 185, 129, 0.1)",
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
    row: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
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
