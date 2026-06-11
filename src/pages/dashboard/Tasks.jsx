import { useEffect, useState } from "react";
import { ClipboardList, Play, Trash2, ShieldAlert, ArrowRightLeft, Info, HelpCircle, MapPin } from "lucide-react";
import { getWaitingTasksQueue, createRelocationTask, cancelTask } from "../../services/taskService";
import { getWarehouseLayout, getBinsByAisle } from "../../services/warehouseService";
import DynamicForm from "../../components/DynamicForm";
import Snackbar from "../../components/Snackbar";

export default function Tasks() {
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(false);
    const [layout, setLayout] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({
        sourceLocation: "",
        destinationLocation: "",
        notes: ""
    });

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });

    useEffect(() => {
        loadQueue();
        loadLayout();
        const interval = setInterval(loadQueue, 15000); // Auto refresh queue every 15s
        return () => clearInterval(interval);
    }, []);

    const loadLayout = async () => {
        try {
            const data = await getWarehouseLayout();
            setLayout(data);
        } catch (err) {
            console.error("Failed to load warehouse layout:", err);
        }
    };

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
                type: "custom",
                render: () => (
                    <LocationPicker
                        value={form.sourceLocation}
                        onChange={(v) => setForm({ ...form, sourceLocation: v })}
                        layout={layout}
                    />
                )
            },
            {
                label: "Destination Location",
                type: "custom",
                render: () => (
                    <LocationPicker
                        value={form.destinationLocation}
                        onChange={(v) => setForm({ ...form, destinationLocation: v })}
                        layout={layout}
                    />
                )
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

function LocationPicker({ value, onChange, layout }) {
    const [open, setOpen] = useState(false);
    const [selectedZone, setSelectedZone] = useState("");
    const [selectedAisle, setSelectedAisle] = useState("");
    const [selectedBin, setSelectedBin] = useState("");
    const [bins, setBins] = useState([]);
    const [loadingBins, setLoadingBins] = useState(false);

    // Natural sort helper
    const naturalSort = (a, b, key) =>
        (a[key] || "").localeCompare(b[key] || "", undefined, {
            numeric: true,
            sensitivity: "base",
        });

    const zones = layout ? [...(layout.zones || [])].sort((a, b) => naturalSort(a, b, "name")) : [];
    const selectedZoneObj = zones.find(z => z.name === selectedZone);
    const aisles = selectedZoneObj ? [...(selectedZoneObj.aisles || [])].sort((a, b) => naturalSort(a, b, "code")) : [];

    // Sync values from typing/parsing
    useEffect(() => {
        if (!value) {
            setSelectedZone("");
            setSelectedAisle("");
            setSelectedBin("");
            setBins([]);
            return;
        }
        const parts = value.split("/").map(s => s.trim());
        const zoneName = parts[0] || "";
        const aisleCode = parts[1] || "";
        const binCode = parts[2] || "";

        if (zoneName !== selectedZone) {
            setSelectedZone(zoneName);
            setSelectedAisle("");
            setSelectedBin("");
            setBins([]);
        }

        if (aisleCode && aisleCode !== selectedAisle) {
            setSelectedAisle(aisleCode);
            setSelectedBin("");
            
            // Trigger loading bins for this aisle
            const selectedZoneObj = zones.find(z => z.name === zoneName);
            if (selectedZoneObj) {
                const aisleObj = (selectedZoneObj.aisles || []).find(a => a.code === aisleCode);
                if (aisleObj) {
                    setLoadingBins(true);
                    getBinsByAisle(aisleObj.id, 0, 1000)
                        .then(res => {
                            const fetchedBins = [...(res.content || [])].sort((a, b) => naturalSort(a, b, "binCode"));
                            setBins(fetchedBins);
                        })
                        .catch(err => console.error("Failed to fetch bins:", err))
                        .finally(() => setLoadingBins(false));
                }
            }
        }

        if (binCode && binCode !== selectedBin) {
            setSelectedBin(binCode);
        }
    }, [value, layout]);

    // Handle Zone dropdown change
    const handleZoneChange = (zoneName) => {
        setSelectedZone(zoneName);
        setSelectedAisle("");
        setSelectedBin("");
        setBins([]);
        onChange(zoneName);
    };

    // Handle Aisle dropdown change
    const handleAisleChange = async (aisleCode) => {
        setSelectedAisle(aisleCode);
        setSelectedBin("");
        const path = `${selectedZone} / ${aisleCode}`;
        onChange(path);

        const aisleObj = aisles.find(a => a.code === aisleCode);
        if (aisleObj) {
            setLoadingBins(true);
            try {
                const res = await getBinsByAisle(aisleObj.id, 0, 1000);
                const fetchedBins = [...(res.content || [])].sort((a, b) => naturalSort(a, b, "binCode"));
                setBins(fetchedBins);
            } catch (err) {
                console.error("Failed to load bins for aisle", err);
            } finally {
                setLoadingBins(false);
            }
        }
    };

    // Handle Bin dropdown change
    const handleBinChange = (binCode) => {
        setSelectedBin(binCode);
        const path = `${selectedZone} / ${selectedAisle} / ${binCode}`;
        onChange(path);
        setOpen(false); // Auto close when full path is built
    };

    return (
        <div style={pickerStyles.container}>
            <div style={pickerStyles.inputWrapper}>
                <input
                    className="input-field"
                    type="text"
                    value={value}
                    placeholder="e.g. Zone-A / Aisle-1 / Bin-05"
                    onChange={(e) => onChange(e.target.value)}
                    style={{ flex: 1, paddingRight: "40px" }}
                />
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    style={{
                        ...pickerStyles.toggleBtn,
                        color: open ? "var(--accent-primary)" : "var(--text-secondary)"
                    }}
                    title="Toggle guided location picker"
                >
                    <MapPin size={18} />
                </button>
            </div>

            {open && (
                <div style={pickerStyles.dropdownPanel} className="glass-panel">
                    <div style={pickerStyles.panelHeader}>
                        <span style={pickerStyles.panelTitle}>Guided Location Picker</span>
                    </div>

                    <div style={pickerStyles.selectorsGrid}>
                        {/* Zone Selector */}
                        <div style={pickerStyles.selectWrapper}>
                            <label style={pickerStyles.selectLabel}>1. Zone</label>
                            <select
                                className="input-field"
                                value={selectedZone}
                                onChange={(e) => handleZoneChange(e.target.value)}
                                style={pickerStyles.select}
                            >
                                <option value="">Select Zone</option>
                                {zones.map(z => (
                                    <option key={z.id} value={z.name}>{z.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Aisle Selector */}
                        <div style={pickerStyles.selectWrapper}>
                            <label style={pickerStyles.selectLabel}>2. Aisle</label>
                            <select
                                className="input-field"
                                value={selectedAisle}
                                onChange={(e) => handleAisleChange(e.target.value)}
                                disabled={!selectedZone}
                                style={pickerStyles.select}
                            >
                                <option value="">Select Aisle</option>
                                {aisles.map(a => (
                                    <option key={a.id} value={a.code}>{a.code}</option>
                                ))}
                            </select>
                        </div>

                        {/* Bin Selector */}
                        <div style={pickerStyles.selectWrapper}>
                            <label style={pickerStyles.selectLabel}>3. Bin</label>
                            <select
                                className="input-field"
                                value={selectedBin}
                                onChange={(e) => handleBinChange(e.target.value)}
                                disabled={!selectedAisle || loadingBins}
                                style={pickerStyles.select}
                            >
                                <option value="">{loadingBins ? "Loading..." : "Select Bin"}</option>
                                {bins.map(b => (
                                    <option key={b.id} value={b.binCode}>{b.binCode}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const pickerStyles = {
    container: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        width: "100%"
    },
    inputWrapper: {
        position: "relative",
        display: "flex",
        alignItems: "center",
        width: "100%"
    },
    toggleBtn: {
        position: "absolute",
        right: "12px",
        background: "none",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "4px",
        transition: "color 0.2s",
        zIndex: 5
    },
    dropdownPanel: {
        padding: "16px",
        background: "rgba(15, 23, 42, 0.95)",
        border: "1px solid var(--glass-border)",
        borderRadius: "12px",
        boxShadow: "var(--glass-shadow)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        marginTop: "4px",
        zIndex: 10
    },
    panelHeader: {
        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        paddingBottom: "8px",
        marginBottom: "4px"
    },
    panelTitle: {
        fontSize: "12px",
        fontWeight: "600",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        color: "var(--text-secondary)"
    },
    selectorsGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "8px"
    },
    selectWrapper: {
        display: "flex",
        flexDirection: "column",
        gap: "4px"
    },
    selectLabel: {
        fontSize: "11px",
        color: "var(--text-secondary)",
        fontWeight: "500"
    },
    select: {
        padding: "8px 12px",
        fontSize: "13px",
        height: "36px",
        background: "rgba(30, 41, 59, 0.8)",
        color: "var(--text-primary)",
        cursor: "pointer",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        borderRadius: "8px"
    }
};
