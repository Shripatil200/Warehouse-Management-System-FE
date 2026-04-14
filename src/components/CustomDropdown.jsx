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

    /* ✅ FIX 1: USE CLICK INSTEAD OF MOUSEDOWN */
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

    /* ✅ CLOSE ON SCROLL / RESIZE */
    useEffect(() => {
        const handleScroll = () => setOpen(false);
        const handleResize = () => setOpen(false);

        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    /* ✅ CALCULATE POSITION */
    const calculatePosition = () => {
        if (!ref.current) return;

        const rect = ref.current.getBoundingClientRect();

        setPosition({
            top: rect.bottom + window.scrollY,
            left: rect.left + window.scrollX,
            width: rect.width,
        });
    };

    const toggleDropdown = () => {
        if (!open) calculatePosition();
        setOpen(!open);
    };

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
                                /* ✅ FIX 2: USE onMouseDown */
                                onMouseDown={(e) => {
                                    e.stopPropagation(); // prevent premature close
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