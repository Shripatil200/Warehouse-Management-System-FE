import { Plus } from "lucide-react";

export default function SquareBox({
    id,
    name,
    filledSpace = 0,
    isSelected = false,
    isAdd = false,
    isActive = true,
    onClick,
}) {
    const getColor = () => {
        if (!isActive) return "var(--text-secondary)";
        if (filledSpace > 80) return "var(--error)";
        if (filledSpace > 50) return "var(--warning)";
        return "var(--success)";
    };

    if (isAdd) {
        return (
            <div
                onClick={onClick}
                style={{
                    ...styles.box,
                    ...styles.addBox,
                }}
            >
                <Plus size={28} />
            </div>
        );
    }

    return (
        <div
            data-id={id}
            onClick={() => isActive && onClick?.(id)}
            style={{
                ...styles.box,
                background: isSelected ? "rgba(59, 130, 246, 0.15)" : "var(--glass-bg)",
                border: isSelected
                    ? "2px solid var(--accent-primary)"
                    : "1px solid var(--glass-border)",
                opacity: isActive ? 1 : 0.6,
                cursor: isActive ? "pointer" : "not-allowed",
                boxShadow: isSelected ? "0 0 12px rgba(59, 130, 246, 0.3)" : "none",
            }}
            onMouseEnter={(e) => {
                if (isActive && !isSelected) {
                    e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                }
            }}
            onMouseLeave={(e) => {
                if (isActive && !isSelected) {
                    e.currentTarget.style.background = "var(--glass-bg)";
                }
            }}
        >
            {!isActive && <div style={styles.badge}>OFF</div>}

            <div style={{...styles.name, color: isSelected ? "var(--accent-primary)" : "var(--text-primary)"}} title={name}>
                {name}
            </div>

            <div style={styles.percent}>
                {isActive ? `${filledSpace}%` : "Inactive"}
            </div>

            <div style={styles.bar}>
                <div
                    style={{
                        width: isActive ? `${Math.min(filledSpace, 100)}%` : "100%",
                        background: getColor(),
                        height: "100%",
                        transition: "0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                />
            </div>
        </div>
    );
}

const styles = {
    box: {
        width: "90px",
        height: "90px",
        borderRadius: "12px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "8px",
        boxSizing: "border-box",
        position: "relative",
        transition: "all 0.2s ease",
        backdropFilter: "blur(8px)",
    },

    addBox: {
        border: "2px dashed var(--glass-border)",
        background: "transparent",
        color: "var(--text-secondary)",
        cursor: "pointer",
    },

    name: {
        fontSize: "13px",
        fontWeight: "600",
        textAlign: "center",
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        letterSpacing: "0.2px",
    },

    percent: {
        fontSize: "11px",
        color: "var(--text-secondary)",
        marginTop: "4px",
    },

    bar: {
        width: "100%",
        height: "4px",
        background: "rgba(0,0,0,0.3)",
        borderRadius: "4px",
        marginTop: "8px",
        overflow: "hidden",
    },

    badge: {
        position: "absolute",
        top: "4px",
        right: "4px",
        fontSize: "9px",
        background: "var(--text-secondary)",
        color: "var(--bg-primary)",
        padding: "2px 4px",
        borderRadius: "4px",
        fontWeight: "bold",
    },
};