import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createWarehouse } from "../services/warehouseService";
import { namePattern, phonePattern, emailPattern } from "../constants";
import Snackbar from "../components/Snackbar";

export default function CreateWarehouse() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        location: "",
        adminName: "",
        adminContact: "",
        adminEmail: "",
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [loading, setLoading] = useState(false);

    // ✅ FIXED: include redirect inside snackbar state
    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "success",
        redirect: false,
    });

    // ✅ SHOW SNACKBAR
    const showSnackbar = (message, type = "success", shouldRedirect = false) => {
        setSnackbar({
            open: true,
            message,
            type,
            redirect: shouldRedirect,
        });
    };

    // ✅ HANDLE CLOSE (NO stale state now)
    const handleCloseSnackbar = () => {
        setSnackbar((prev) => {
            if (prev.redirect) {
                navigate("/login"); // ✅ guaranteed to work
            }

            return {
                open: false,
                message: "",
                type: "success",
                redirect: false,
            };
        });
    };

    // ✅ VALIDATION
    const validate = (fieldValues = form) => {
        let temp = {};

        if (!fieldValues.name.trim()) {
            temp.name = "Warehouse name is required";
        } else if (!namePattern.test(fieldValues.name)) {
            temp.name = "Invalid warehouse name";
        }

        if (!fieldValues.location.trim()) {
            temp.location = "Location is required";
        }

        if (!fieldValues.adminName.trim()) {
            temp.adminName = "Admin name is required";
        } else if (!namePattern.test(fieldValues.adminName)) {
            temp.adminName = "Invalid admin name";
        }

        if (!fieldValues.adminContact) {
            temp.adminContact = "Contact number is required";
        } else if (!phonePattern.test(fieldValues.adminContact)) {
            temp.adminContact = "Enter valid contact number";
        }

        if (!fieldValues.adminEmail) {
            temp.adminEmail = "Email is required";
        } else if (!emailPattern.test(fieldValues.adminEmail)) {
            temp.adminEmail = "Invalid email format";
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

    // ✅ SUBMIT
    const handleSubmit = async (e) => {
        e.preventDefault();

        setTouched({
            name: true,
            location: true,
            adminName: true,
            adminContact: true,
            adminEmail: true,
        });

        if (!validate()) return;

        try {
            setLoading(true);

            const res = await createWarehouse(form);

            console.log("API RESPONSE:", res); // debug

            if (res.success) {
                showSnackbar(
                    "Warehouse Created Successfully! Check your email for login details",
                    "success",
                    true // ✅ redirect after snackbar
                );

                setForm({
                    name: "",
                    location: "",
                    adminName: "",
                    adminContact: "",
                    adminEmail: "",
                });

                setErrors({});
                setTouched({});
            }
        } catch (err) {
            showSnackbar(err.message || "Something went wrong", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h2>Create Warehouse</h2>

                <form onSubmit={handleSubmit} style={styles.form}>

                    <input name="name" placeholder="Warehouse Name"
                        value={form.name} onChange={handleChange} onBlur={handleBlur} style={styles.input} />
                    {touched.name && errors.name && <p style={styles.error}>{errors.name}</p>}

                    <input name="location" placeholder="Location"
                        value={form.location} onChange={handleChange} onBlur={handleBlur} style={styles.input} />
                    {touched.location && errors.location && <p style={styles.error}>{errors.location}</p>}

                    <input name="adminName" placeholder="Admin Name"
                        value={form.adminName} onChange={handleChange} onBlur={handleBlur} style={styles.input} />
                    {touched.adminName && errors.adminName && <p style={styles.error}>{errors.adminName}</p>}

                    <input name="adminContact" placeholder="Contact Number"
                        value={form.adminContact} onChange={handleChange} onBlur={handleBlur} style={styles.input} />
                    {touched.adminContact && errors.adminContact && <p style={styles.error}>{errors.adminContact}</p>}

                    <input name="adminEmail" placeholder="Admin Email"
                        value={form.adminEmail} onChange={handleChange} onBlur={handleBlur} style={styles.input} />
                    {touched.adminEmail && errors.adminEmail && <p style={styles.error}>{errors.adminEmail}</p>}

                    <button type="submit" style={styles.button} disabled={loading}>
                        {loading ? "Creating..." : "Create Warehouse"}
                    </button>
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
};