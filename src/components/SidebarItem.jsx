export default function SidebarItem({ label, active, onClick }) {
    return (
        <div
            onClick={onClick}
            style={{
                padding: "12px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                marginBottom: "10px",
                background: active ? "#2563eb" : "transparent",
                color: active ? "#fff" : "#333",
                transition: "0.2s",
                fontWeight: active ? "600" : "400",
            }}
        >
            {label}
        </div>
    );
}