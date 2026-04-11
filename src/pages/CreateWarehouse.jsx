import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCheckCircle } from "react-icons/fa";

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

    /* ================= VALIDATION ================= */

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

    /* ================= HANDLERS ================= */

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

    /* ================= OTP ================= */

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

    /* ================= SUBMIT ================= */

    const handleSubmit = async () => {
        if (!isFormValid()) return;

        if (!emailToken || !contactToken) {
            showSnackbar("Verify email and contact first", "error");
            return;
        }

        await createWarehouse({
            ...form,
            emailToken,
            contactToken,
        });

        showSnackbar("Warehouse Created!", "success", true);
    };

    /* ================= UI ================= */

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h2>Create Warehouse</h2>

                {renderInput("name", "Warehouse Name")}
                {renderInput("location", "Location")}
                {renderInput("adminName", "Admin Name")}

                <div style={styles.row}>
                    {renderInput("adminContact", "Contact", contactVerified)}
                    {contactVerified ? (
                        <span style={styles.verified}><FaCheckCircle /> Verified</span>
                    ) : (
                        <button style={styles.verifyBtn} onClick={openContactOtp}>Verify</button>
                    )}
                </div>

                <div style={styles.row}>
                    {renderInput("adminEmail", "Email", emailVerified)}
                    {emailVerified ? (
                        <span style={styles.verified}><FaCheckCircle /> Verified</span>
                    ) : (
                        <button style={styles.verifyBtn} onClick={openEmailOtp}>Verify</button>
                    )}
                </div>

                <div style={styles.inputWrapper}>
                    <input
                        style={styles.inputWithIcon}
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                    />
                    <span style={styles.eyeIcon} onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </span>
                </div>
                {touched.password && errors.password && <span style={styles.error}>{errors.password}</span>}

                <button
                    style={{
                        ...styles.submitBtn,
                        background: isFormValid() ? "#2563eb" : "#9ca3af",
                        cursor: isFormValid() ? "pointer" : "not-allowed",
                    }}
                    onClick={handleSubmit}
                    disabled={!isFormValid()}
                >
                    Create
                </button>
            </div>

            <OtpModal
                open={otpModal.open}
                type={otpModal.type}
                identifier={otpModal.type === "email" ? form.adminEmail : form.adminContact}
                onClose={() => setOtpModal({ open: false, type: "" })}
                onVerify={handleVerifyOtp}
                onResend={otpModal.type === "email" ? openEmailOtp : openContactOtp} // ✅ FIX
                loading={otpLoading}
            />

            <Snackbar {...snackbar} onClose={handleCloseSnackbar} />
        </div>
    );

    function renderInput(name, placeholder, disabled = false) {
        return (
            <>
                <input
                    style={{
                        ...styles.input,
                        background: disabled ? "#f3f4f6" : "#fff",
                    }}
                    name={name}
                    placeholder={placeholder}
                    value={form[name]}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={disabled}
                />
                {touched[name] && errors[name] && (
                    <span style={styles.error}>{errors[name]}</span>
                )}
            </>
        );
    }
}

/* ================= STYLES ================= */

const styles = {
    container: {
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f5f7fb",
    },
    card: {
        width: "420px",
        padding: "24px",
        background: "#fff",
        borderRadius: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
    },
    input: {
        width: "100%",
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid #ccc",
        boxSizing: "border-box",
    },
    row: {
        display: "flex",
        gap: "8px",
        alignItems: "center",
    },
    verifyBtn: {
        padding: "8px 12px",
        borderRadius: "8px",
        border: "none",
        background: "#e5e7eb",
        cursor: "pointer",
    },
    submitBtn: {
        marginTop: "10px",
        padding: "12px",
        color: "#fff",
        border: "none",
        borderRadius: "10px",
    },
    inputWrapper: {
        position: "relative",
    },
    inputWithIcon: {
        width: "100%",
        padding: "10px 40px 10px 10px",
        borderRadius: "8px",
        border: "1px solid #ccc",
        boxSizing: "border-box",
    },
    eyeIcon: {
        position: "absolute",
        right: "10px",
        top: "50%",
        transform: "translateY(-50%)",
        cursor: "pointer",
    },
    error: {
        color: "red",
        fontSize: "12px",
    },
    verified: {
        color: "green",
        display: "flex",
        alignItems: "center",
        gap: "4px",
        fontSize: "12px",
    },
};