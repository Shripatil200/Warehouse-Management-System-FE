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
        if (!isActive) return "#9ca3af";

        if (filledSpace > 80) return "#dc2626";
        if (filledSpace > 50) return "#f59e0b";
        return "#16a34a";
    };

    // ➕ ADD BOX
    if (isAdd) {
        return (
            <div
                onClick={onClick}
                style={{
                    ...styles.box,
                    ...styles.addBox,
                }}
            >
                +
            </div>
        );
    }

    return (
        <div
            data-id={id}
            onClick={() => isActive && onClick?.(id)}
            style={{
                ...styles.box,
                border: isSelected
                    ? "2px solid #2563eb"
                    : "1px solid #e5e7eb",
                opacity: isActive ? 1 : 0.55,
                cursor: isActive ? "pointer" : "not-allowed",
                background: isActive ? "#ffffff" : "#f3f4f6",
            }}
        >
            {/* STATUS BADGE */}
            {!isActive && <div style={styles.badge}>OFF</div>}

            <div style={styles.name} title={name}>
                {name}
            </div>

            <div style={styles.percent}>
                {isActive ? `${filledSpace}%` : "Inactive"}
            </div>

            <div style={styles.bar}>
                <div
                    style={{
                        width: isActive ? `${filledSpace}%` : "100%",
                        background: getColor(),
                        height: "100%",
                        transition: "0.3s",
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
        padding: "6px",
        boxSizing: "border-box",
        position: "relative",
        transition: "all 0.2s ease",
        background: "#fff",
    },

    addBox: {
        border: "2px dashed #9ca3af",
        color: "#6b7280",
        fontSize: "26px",
        fontWeight: "bold",
        alignItems: "center",
        justifyContent: "center",
    },

    name: {
        fontSize: "12px",
        fontWeight: "600",
        textAlign: "center",
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
    },

    percent: {
        fontSize: "11px",
        color: "#6b7280",
        marginTop: "2px",
    },

    bar: {
        width: "100%",
        height: "6px",
        background: "#e5e7eb",
        borderRadius: "4px",
        marginTop: "6px",
        overflow: "hidden",
    },

    badge: {
        position: "absolute",
        top: "4px",
        right: "6px",
        fontSize: "9px",
        background: "#9ca3af",
        color: "#fff",
        padding: "2px 5px",
        borderRadius: "6px",
    },
};