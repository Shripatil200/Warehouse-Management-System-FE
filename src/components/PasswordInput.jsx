import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({
    name,
    value,
    onChange,
    onBlur,
    placeholder,
}) {
    const [show, setShow] = useState(false);

    return (
        <div style={styles.wrapper}>
            <input
                type={show ? "text" : "password"}
                name={name}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                placeholder={placeholder}
                style={styles.input}
            />

            <button
                type="button"
                onClick={() => setShow((prev) => !prev)}
                className="eye-btn"   // ✅ required for hover
                style={styles.eye}
            >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
}

const styles = {
    wrapper: {
        position: "relative",
        width: "100%",
    },
    input: {
        padding: "10px 40px 10px 10px",
        borderRadius: "6px",
        border: "1px solid #ccc",
        width: "100%",
        boxSizing: "border-box",
    },
    eye: {
        position: "absolute",
        right: "10px",
        top: "50%",
        transform: "translateY(-50%)",
        background: "none",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: 0.6, // 👈 default faded
        transition: "opacity 0.2s ease",
    },
};