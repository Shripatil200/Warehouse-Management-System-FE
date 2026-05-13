import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { CheckCircle2, Factory, ArrowLeft, Eye, EyeOff } from "lucide-react";

import { createWarehouse } from "../services/warehouseService";
import {
    sendEmailOtp,
    verifyEmailOtp,
    sendContactOtp,
    verifyContactOtp
} from "../services/authService";

import { namePattern, phonePattern, emailPattern } from "../constants";
import Snackbar from "../components/Snackbar";
import OtpModal from "../components/OtpModal";

export default function CreateWarehouse() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        location: "",
        adminName: "",
        adminContact: "",
        adminEmail: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [touched, setTouched] = useState({});
    const [errors, setErrors] = useState({});

    const [emailVerified, setEmailVerified] = useState(false);
    const [contactVerified, setContactVerified] = useState(false);

    const [emailToken, setEmailToken] = useState("");
    const [contactToken, setContactToken] = useState("");

    const [otpLoading, setOtpLoading] = useState(false);
    const [otpModal, setOtpModal] = useState({ open: false, type: "" });

    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "success",
        redirect: false,
    });

    const validateField = (name, value) => {
        switch (name) {
            case "name":
                if (!value.trim()) return "Name required";
                if (!namePattern.test(value)) return "Invalid name";
                return "";
            case "location":
                if (!value.trim()) return "Location required";
                return "";
            case "adminName":
                if (!value.trim()) return "Admin name required";
                return "";
            case "adminContact":
                if (!value.trim()) return "Contact required";
                if (!phonePattern.test(value)) return "Invalid contact";
                return "";
            case "adminEmail":
                if (!value.trim()) return "Email required";
                if (!emailPattern.test(value)) return "Invalid email";
                return "";
            case "password":
                if (!value) return "Password required";
                if (value.length < 8) return "Min 8 characters";
                return "";
            default:
                return "";
        }
    };

    const isFormValid = () => {
        const hasErrors = Object.keys(form).some(
            (key) => validateField(key, form[key]) !== ""
        );

        const hasEmpty = Object.values(form).some(
            (val) => !val || !val.trim()
        );

        return !hasErrors && !hasEmpty && emailVerified && contactVerified;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({ ...prev, [name]: value }));

        setErrors((prev) => ({
            ...prev,
            [name]: validateField(name, value),
        }));

        if (name === "adminEmail") {
            setEmailVerified(false);
            setEmailToken("");
        }

        if (name === "adminContact") {
            setContactVerified(false);
            setContactToken("");
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;

        setTouched((prev) => ({ ...prev, [name]: true }));

        setErrors((prev) => ({
            ...prev,
            [name]: validateField(name, value),
        }));
    };

    const showSnackbar = (message, type = "success", redirect = false) => {
        setSnackbar({ open: true, message, type, redirect });
    };

    const handleCloseSnackbar = () => {
        if (snackbar.redirect) navigate("/login");
        setSnackbar({ open: false, message: "", type: "success", redirect: false });
    };

    const openEmailOtp = async () => {
        const email = form.adminEmail.trim().toLowerCase();

        if (!emailPattern.test(email)) {
            showSnackbar("Enter valid email first", "error");
            return;
        }

        await sendEmailOtp(email);
        showSnackbar("OTP sent to email");
        setOtpModal({ open: true, type: "email" });
    };

    const openContactOtp = async () => {
        const contact = form.adminContact.trim();

        if (!phonePattern.test(contact)) {
            showSnackbar("Enter valid contact first", "error");
            return;
        }

        await sendContactOtp(contact);
        showSnackbar("OTP sent to contact");
        setOtpModal({ open: true, type: "contact" });
    };

    const handleVerifyOtp = async (otp) => {
        try {
            if (!otp || !otp.trim()) {
                showSnackbar("Enter OTP", "error");
                return;
            }

            setOtpLoading(true);

            if (otpModal.type === "email") {
                const res = await verifyEmailOtp({
                    identifier: form.adminEmail.trim().toLowerCase(),
                    otp,
                });
                setEmailToken(res.emailToken);
                setEmailVerified(true);
            } else {
                const res = await verifyContactOtp({
                    identifier: form.adminContact.trim(),
                    otp,
                });
                setContactToken(res.contactToken);
                setContactVerified(true);
            }

            setOtpModal({ open: false, type: "" });
            showSnackbar("Verified successfully");
        } catch (err) {
            showSnackbar(err.message, "error");
        } finally {
            setOtpLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!isFormValid()) return;

        if (!emailToken || !contactToken) {
            showSnackbar("Verify email and contact first", "error");
            return;
        }

        try {
            await createWarehouse({
                ...form,
                emailToken,
                contactToken,
            });

            showSnackbar("Warehouse Created!", "success", true);
        } catch (err) {
            showSnackbar(err.message, "error");
        }
    };

    const renderInput = (name, placeholder, type = "text", disabled = false, verified = false, onVerify = null) => {
        return (
            <div style={styles.inputGroup}>
                <label style={styles.label}>{placeholder}</label>
                <div style={styles.inputWithAction}>
                    <input
                        className="input-field"
                        style={{
                            ...(disabled && { background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }),
                            paddingRight: onVerify ? '80px' : name === 'password' ? '40px' : '16px'
                        }}
                        type={type}
                        name={name}
                        placeholder={`Enter ${placeholder.toLowerCase()}`}
                        value={form[name]}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={disabled}
                    />
                    
                    {onVerify && !verified && (
                        <button type="button" style={styles.verifyBtn} onClick={onVerify}>Verify</button>
                    )}
                    {verified && (
                        <span style={styles.verifiedBadge}><CheckCircle2 size={16} /></span>
                    )}
                    {name === "password" && (
                        <button 
                            type="button" 
                            style={styles.eyeBtn} 
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    )}
                </div>
                {touched[name] && errors[name] && (
                    <span style={styles.error}>{errors[name]}</span>
                )}
            </div>
        );
    };

    return (
        <div style={styles.container}>
             {/* Background elements */}
            <div style={styles.blob1} className="animate-float"></div>
            <div style={styles.blob2} className="animate-float" style={{ ...styles.blob2, animationDelay: '3s' }}></div>

            <button 
                style={styles.backBtn}
                onClick={() => navigate('/')}
            >
                <ArrowLeft size={20} /> Back home
            </button>

            <div className="glass-panel animate-fade-in" style={styles.card}>
                <div style={styles.header}>
                    <div style={styles.iconWrapper}>
                        <Factory size={28} color="#10b981" />
                    </div>
                    <div>
                        <h2 style={styles.title}>Initialize Workspace</h2>
                        <p style={styles.subtitle}>Set up a new warehouse and admin account.</p>
                    </div>
                </div>

                <div style={styles.formGrid}>
                    <div style={styles.column}>
                        <h3 style={styles.sectionTitle}>Warehouse Details</h3>
                        {renderInput("name", "Warehouse Name")}
                        {renderInput("location", "Location")}
                    </div>
                    
                    <div style={styles.column}>
                        <h3 style={styles.sectionTitle}>Admin Credentials</h3>
                        {renderInput("adminName", "Admin Name")}
                        {renderInput("adminContact", "Contact Number", "text", contactVerified, contactVerified, openContactOtp)}
                        {renderInput("adminEmail", "Email Address", "email", emailVerified, emailVerified, openEmailOtp)}
                        {renderInput("password", "Password", showPassword ? "text" : "password")}
                    </div>
                </div>

                <button
                    className="btn-primary"
                    style={{
                        ...styles.submitBtn,
                        background: isFormValid() ? "var(--accent-gradient)" : "rgba(255,255,255,0.1)",
                        color: isFormValid() ? "#fff" : "var(--text-secondary)",
                        cursor: isFormValid() ? "pointer" : "not-allowed",
                        boxShadow: isFormValid() ? "0 4px 15px rgba(59, 130, 246, 0.3)" : "none"
                    }}
                    onClick={handleSubmit}
                    disabled={!isFormValid()}
                >
                    Create Workspace
                </button>

                <div style={styles.footer}>
                    Already registered? <Link to="/login" style={styles.link}>Sign in</Link>
                </div>
            </div>

            {/* Need to style OtpModal later, it might look out of place if not updated */}
            <OtpModal
                open={otpModal.open}
                type={otpModal.type}
                identifier={otpModal.type === "email" ? form.adminEmail : form.adminContact}
                onClose={() => setOtpModal({ open: false, type: "" })}
                onVerify={handleVerifyOtp}
                onResend={otpModal.type === "email" ? openEmailOtp : openContactOtp}
                loading={otpLoading}
            />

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
        filter: "blur(90px)",
        opacity: 0.2,
        borderRadius: "50%",
        zIndex: 0,
    },
    blob2: {
        position: "absolute",
        bottom: "10%",
        right: "15%",
        width: "300px",
        height: "300px",
        background: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
        filter: "blur(90px)",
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
        maxWidth: "800px",
        padding: "40px",
        position: "relative",
        zIndex: 2,
        display: "flex",
        flexDirection: "column",
        gap: "32px",
    },
    header: {
        display: "flex",
        alignItems: "center",
        gap: "20px",
        borderBottom: "1px solid var(--glass-border)",
        paddingBottom: "24px",
    },
    iconWrapper: {
        width: "56px",
        height: "56px",
        borderRadius: "16px",
        background: "rgba(16, 185, 129, 0.1)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    },
    title: {
        fontSize: "24px",
        fontWeight: "700",
        marginBottom: "4px",
    },
    subtitle: {
        color: "var(--text-secondary)",
        fontSize: "14px",
    },
    formGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
        gap: "32px",
    },
    column: {
        display: "flex",
        flexDirection: "column",
        gap: "16px",
    },
    sectionTitle: {
        fontSize: "16px",
        fontWeight: "600",
        color: "var(--accent-primary)",
        marginBottom: "8px",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
    },
    inputGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "6px",
    },
    label: {
        fontSize: "13px",
        fontWeight: "500",
        color: "var(--text-primary)",
    },
    inputWithAction: {
        position: "relative",
        width: "100%",
    },
    verifyBtn: {
        position: "absolute",
        right: "6px",
        top: "6px",
        bottom: "6px",
        background: "rgba(59, 130, 246, 0.2)",
        color: "#60a5fa",
        border: "none",
        borderRadius: "6px",
        padding: "0 12px",
        fontSize: "12px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "all 0.2s",
    },
    verifiedBadge: {
        position: "absolute",
        right: "12px",
        top: "50%",
        transform: "translateY(-50%)",
        color: "#10b981",
        display: "flex",
    },
    eyeBtn: {
        position: "absolute",
        right: "12px",
        top: "50%",
        transform: "translateY(-50%)",
        background: "none",
        border: "none",
        color: "var(--text-secondary)",
        cursor: "pointer",
        display: "flex",
        padding: 0,
    },
    error: {
        color: "var(--error)",
        fontSize: "12px",
        marginTop: "2px",
    },
    submitBtn: {
        width: "100%",
        padding: "16px",
        fontSize: "16px",
        marginTop: "16px",
        transition: "all 0.3s ease",
    },
    footer: {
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