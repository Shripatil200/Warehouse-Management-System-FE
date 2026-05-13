import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({
    name,
    value,
    onChange,
    onBlur,
    placeholder,
    className = ""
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
                className={className}
                style={{ ...styles.input, paddingRight: '40px' }}
            />

            <button
                type="button"
                onClick={() => setShow((prev) => !prev)}
                className="eye-btn"
                style={styles.eye}
            >
                {show ? <EyeOff size={18} color="var(--text-secondary)" /> : <Eye size={18} color="var(--text-secondary)" />}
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
        // Will rely mostly on .input-field class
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
        opacity: 0.7,
        transition: "opacity 0.2s ease",
        padding: "4px"
    },
};