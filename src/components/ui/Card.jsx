export default function Card({ title, value, children, color = "var(--text-primary)" }) {
    return (
        <div className="glass-panel" style={styles.card}>
            {title && <h4 style={styles.title}>{title}</h4>}

            {value && (
                <p style={{ ...styles.value, color }}>
                    {value}
                </p>
            )}

            <div style={styles.content}>
                {children}
            </div>
        </div>
    );
}

const styles = {
    card: {
        padding: "24px",
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
    },

    title: {
        color: "var(--text-secondary)",
        fontSize: "14px",
        fontWeight: "600",
        letterSpacing: "0.5px",
        textTransform: "uppercase",
        marginBottom: "12px",
    },

    value: {
        fontSize: "28px",
        fontWeight: "bold",
        margin: "0 0 12px 0",
    },

    content: {
        flex: 1,
    }
};