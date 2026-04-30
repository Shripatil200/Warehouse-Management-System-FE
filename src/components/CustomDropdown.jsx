import { useState, useRef, useEffect } from "react";
import { FiChevronDown } from "react-icons/fi";

export default function CustomDropdown({
    value,
    onChange,
    options = [],
    placeholder = "Select",
    width = "200px",
}) {
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState({});
    const ref = useRef();

    /* ✅ CLOSE ON OUTSIDE CLICK */
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("click", handleClickOutside);
        return () =>
            document.removeEventListener("click", handleClickOutside);
    }, []);

    /* ✅ CALCULATE POSITION (CORRECT) */
    const calculatePosition = () => {
        if (!ref.current) return;

        const rect = ref.current.getBoundingClientRect();

        setPosition({
            top: rect.bottom,
            left: rect.left,
            width: rect.width,
        });
    };

    const toggleDropdown = () => {
        if (!open) calculatePosition();
        setOpen(!open);
    };

    /* ✅ FOLLOW SCROLL (instead of closing) */
    useEffect(() => {
        const handleScroll = () => {
            if (open) calculatePosition();
        };

        const handleResize = () => {
            if (open) calculatePosition();
        };

        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", handleResize);
        };
    }, [open]);

    return (
        <>
            {/* INPUT */}
            <div ref={ref} style={{ ...styles.container, width }}>
                <div style={styles.input} onClick={toggleDropdown}>
                    <span style={styles.value}>
                        {value || placeholder}
                    </span>

                    <FiChevronDown
                        style={{
                            ...styles.arrow,
                            transform: open
                                ? "translateY(-50%) rotate(180deg)"
                                : "translateY(-50%)",
                        }}
                    />
                </div>
            </div>

            {/* DROPDOWN */}
            {open && (
                <div
                    style={{
                        ...styles.menu,
                        top: position.top,
                        left: position.left,
                        width: position.width,
                    }}
                >
                    <div style={styles.scroll}>
                        {options.map((opt, i) => (
                            <div
                                key={i}
                                style={styles.item}
                                onMouseDown={(e) => {
                                    e.stopPropagation();
                                    onChange(opt.value);
                                    setOpen(false);
                                }}
                                onMouseEnter={(e) =>
                                (e.currentTarget.style.background =
                                    "#f3f4f6")
                                }
                                onMouseLeave={(e) =>
                                (e.currentTarget.style.background =
                                    "transparent")
                                }
                            >
                                {opt.label}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}

/* STYLES (UNCHANGED except necessary behavior) */
const styles = {
    container: {
        position: "relative",
    },

    input: {
        padding: "10px 36px 10px 12px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        background: "#fff",
        cursor: "pointer",
        position: "relative",
        fontSize: "14px",
    },

    value: {
        display: "inline-block",
    },

    arrow: {
        position: "absolute",
        right: "10px",
        top: "50%",
        transform: "translateY(-50%)",
        fontSize: "18px",
        color: "#374151",
        transition: "0.2s ease",
    },

    /* 🔥 KEY: fixed positioning (no clipping) */
    menu: {
        position: "fixed",
        background: "#fff",
        border: "1px solid #ddd",
        borderRadius: "8px",
        zIndex: 100000,
        boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
    },

    scroll: {
        maxHeight: "160px",
        overflowY: "auto",
    },

    item: {
        padding: "10px",
        cursor: "pointer",
        fontSize: "14px",
    },
};