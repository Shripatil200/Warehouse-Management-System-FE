export default function Modal({ isOpen, onClose, title, children }) {
    if (!isOpen) return null;

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <div style={styles.header}>
                    <h3>{title}</h3>
                    <button onClick={onClose} style={styles.closeBtn}>✕</button>
                </div>

                <div>{children}</div>
            </div>
        </div>
    );
}

const styles = {
    overlay: {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
    },
    modal: {
        background: "#fff",
        padding: "20px",
        borderRadius: "10px",
        width: "400px",
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "10px",
    },
    closeBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        fontSize: "16px",
    },
};