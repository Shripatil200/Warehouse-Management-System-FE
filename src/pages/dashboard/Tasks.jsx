import { useEffect, useState } from "react";
import { ClipboardList, Play, Trash2, ShieldAlert, ArrowRightLeft, Info, HelpCircle } from "lucide-react";
import { getWaitingTasksQueue, createRelocationTask, cancelTask } from "../../services/taskService";
import DynamicForm from "../../components/DynamicForm";
import Snackbar from "../../components/Snackbar";

export default function Tasks() {
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({
        sourceLocation: "",
        destinationLocation: "",
        notes: ""
    });

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });

    useEffect(() => {
        loadQueue();
        const interval = setInterval(loadQueue, 15000); // Auto refresh queue every 15s
        return () => clearInterval(interval);
    }, []);

    const loadQueue = async () => {
        setLoading(true);
        try {
            const res = await getWaitingTasksQueue();
            setQueue(res.data || []);
        } catch (err) {
            console.error("Failed to load task queue:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateRelocation = async () => {
        try {
            if (!form.sourceLocation) return showSnackbar("Source location is required", "error");
            if (!form.destinationLocation) return showSnackbar("Destination location is required", "error");

            await createRelocationTask(form);
            showSnackbar("Urgent relocation task created!", "success");
            setShowModal(false);
            setForm({ sourceLocation: "", destinationLocation: "", notes: "" });
            loadQueue();
        } catch (err) {
            showSnackbar(err.response?.data?.message || err.message || "Failed to create relocation task", "error");
        }
    };

    const handleCancelTask = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this task?")) return;
        try {
            await cancelTask(id);
            showSnackbar("Task cancelled successfully", "success");
            loadQueue();
        } catch (err) {
            showSnackbar("Failed to cancel task", "error");
        }
    };

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const formConfig = {
        title: "Trigger Urgent Relocation",
        submitLabel: "Spawn Task",
        fields: [
            {
                label: "Source Location",
                type: "text",
                value: form.sourceLocation,
                placeholder: "e.g. Zone-A / Aisle-1 / Bin-05",
                onChange: (v) => setForm({ ...form, sourceLocation: v })
            },
            {
                label: "Destination Location",
                type: "text",
                value: form.destinationLocation,
                placeholder: "e.g. Zone-B / Aisle-3 / Bin-12",
                onChange: (v) => setForm({ ...form, destinationLocation: v })
            },
            {
                label: "Priority & Safety Notes",
                type: "text",
                value: form.notes,
                placeholder: "e.g. Hazardous spill / Stock cleanup",
                onChange: (v) => setForm({ ...form, notes: v })
            }
        ]
    };

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Floor Operations</h1>
                    <p style={styles.subtitle}>Monitor operator task queue and trigger urgent material relocations.</p>
                </div>
                <button className="btn-primary" style={styles.addBtn} onClick={() => setShowModal(true)}>
                    <ArrowRightLeft size={18} /> Relocate Stock
                </button>
            </div>

            <div className="glass-panel" style={styles.mainCard}>
                <div style={styles.queueHeader}>
                    <ClipboardList size={20} color="var(--accent-primary)" />
                    <h3 style={{ fontSize: "18px", fontWeight: "600" }}>Live Waiting Queue</h3>
                    <span style={styles.liveIndicator}>Live</span>
                </div>

                <div style={styles.tableWrapper}>
                    {loading && queue.length === 0 ? (
                        <div style={styles.emptyState}>Loading task queue...</div>
                    ) : queue.length === 0 ? (
                        <div style={styles.emptyState}>No waiting tasks in queue. Operations are clear!</div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Task ID</th>
                                    <th style={styles.th}>Type</th>
                                    <th style={styles.th}>Source</th>
                                    <th style={styles.th}>Destination</th>
                                    <th style={styles.th}>Priority Weight</th>
                                    <th style={styles.th}>Details</th>
                                    <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                </tr>
                            </thead>
                             <tbody>
                                {queue.map((task) => (
                                    <tr key={task.taskId} style={styles.tr}>
                                        <td style={styles.td}>
                                            <span style={styles.idBadge}>{task.taskId.slice(0, 8).toUpperCase()}...</span>
                                        </td>
                                        <td style={styles.td}>
                                            <span style={{
                                                ...styles.typeBadge,
                                                background: task.type === "RELOCATION" ? "rgba(245, 158, 11, 0.1)" : "rgba(59, 130, 246, 0.1)",
                                                color: task.type === "RELOCATION" ? "#f59e0b" : "#60a5fa"
                                            }}>
                                                {task.type}
                                            </span>
                                        </td>
                                        <td style={{ ...styles.td, fontWeight: "500" }}>{task.sourceLocation || "-"}</td>
                                        <td style={{ ...styles.td, fontWeight: "500" }}>{task.destinationLocation || "-"}</td>
                                        <td style={styles.td}>
                                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                                <ShieldAlert size={14} color={task.priorityWeight > 50 ? "var(--error)" : "var(--text-secondary)"} />
                                                <span style={{ fontWeight: "600" }}>{task.priorityWeight}</span>
                                            </div>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-secondary)", fontSize: "13px" }}>
                                                <Info size={14} />
                                                <span>{task.notes || "None"}</span>
                                            </div>
                                        </td>
                                        <td style={{ ...styles.td, textAlign: "right" }}>
                                            <button style={styles.cancelBtn} onClick={() => handleCancelTask(task.taskId)} title="Cancel Task">
                                                <Trash2 size={16} color="var(--error)" /> Cancel
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {showModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "450px" }}>
                        <DynamicForm
                            config={formConfig}
                            onSubmit={handleCreateRelocation}
                            onCancel={() => setShowModal(false)}
                        />
                    </div>
                </div>
            )}

            <Snackbar {...snackbar} onClose={() => setSnackbar({ ...snackbar, open: false })} />
        </div>
    );
}

const styles = {
    container: { display: "flex", flexDirection: "column", gap: "24px" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" },
    title: { fontSize: "28px", fontWeight: "700", marginBottom: "4px" },
    subtitle: { color: "var(--text-secondary)", fontSize: "15px" },
    addBtn: { display: "flex", alignItems: "center", gap: "8px", padding: "10px 20px" },

    mainCard: { padding: "0", display: "flex", flexDirection: "column" },
    queueHeader: { display: "flex", alignItems: "center", gap: "12px", padding: "20px 24px", borderBottom: "1px solid var(--glass-border)" },
    liveIndicator: {
        fontSize: "11px",
        fontWeight: "700",
        color: "#fff",
        background: "var(--success)",
        padding: "2px 8px",
        borderRadius: "10px",
        textTransform: "uppercase",
        animation: "pulse-glow 2s infinite"
    },

    tableWrapper: { overflowX: "auto", padding: "20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },

    idBadge: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px", border: "1px solid var(--glass-border)" },
    typeBadge: { padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", display: "inline-flex" },

    cancelBtn: {
        background: "transparent",
        border: "1px solid rgba(239, 68, 68, 0.2)",
        color: "var(--error)",
        cursor: "pointer",
        padding: "6px 12px",
        borderRadius: "6px",
        fontSize: "13px",
        fontWeight: "600",
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        transition: "all 0.2s"
    },

    emptyState: { padding: "60px 40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" }
};
