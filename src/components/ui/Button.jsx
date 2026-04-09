export default function Button({ children, onClick, type = "primary" }) {
    const getStyle = () => {
        switch (type) {
            case "danger":
                return { background: "#dc2626" };
            case "secondary":
                return { background: "#6b7280" };
            default:
                return { background: "#2563eb" };
        }
    };

    return (
        <button onClick={onClick} style={{ ...styles.button, ...getStyle() }}>
            {children}
        </button>
    );
}

const styles = {
    button: {
        color: "#fff",
        border: "none",
        padding: "10px 16px",
        borderRadius: "8px",
        cursor: "pointer",
    },
};