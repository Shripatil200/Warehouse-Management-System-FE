export default function Input({ label, ...props }) {
    return (
        <div style={styles.wrapper}>
            {label && <label style={styles.label}>{label}</label>}
            <input style={styles.input} {...props} />
        </div>
    );
}

const styles = {
    wrapper: {
        display: "flex",
        flexDirection: "column",
        gap: "6px",
    },
    label: {
        fontSize: "14px",
    },
    input: {
        padding: "10px",
        borderRadius: "6px",
        border: "1px solid #ccc",
    },
};