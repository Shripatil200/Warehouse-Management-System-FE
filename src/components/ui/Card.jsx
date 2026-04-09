export default function Card({ title, value, children, color = "#2563eb" }) {
    return (
        <div style={styles.card}>
            {title && <h4>{title}</h4>}

            {value && (
                <p style={{ ...styles.value, color }}>
                    {value}
                </p>
            )}

            {children}
        </div>
    );
}

const styles = {
    card: {
        background: "#fff",
        padding: "20px",
        borderRadius: "10px",
        boxShadow: "0 4px 10px rgba(0,0,0,0.05)",

        width: "100%",
        minWidth: 0,              // 🔥 VERY IMPORTANT
        boxSizing: "border-box",
    },

    value: {
        fontSize: "24px",
        fontWeight: "bold",
        marginTop: "10px",
    },
};