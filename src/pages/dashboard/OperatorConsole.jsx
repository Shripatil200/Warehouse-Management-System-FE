import { useState, useEffect, useRef } from "react";
import { 
    Play, CheckCircle, AlertTriangle, AlertCircle, RefreshCw, 
    Send, Smartphone, Activity, Key, LogOut, Check, ArrowRight, Layers, Bell, Package, HelpCircle
} from "lucide-react";
import { startTask, completeTask, getCurrentTask } from "../../services/taskService";
import { getOrderById, verifyAndPack } from "../../services/orderService";
import { transferStock } from "../../services/inventoryService";
import Snackbar from "../../components/Snackbar";

export default function OperatorConsole() {
    const [currentTask, setCurrentTask] = useState(null);
    const [orderDetails, setOrderDetails] = useState(null);
    const [loading, setLoading] = useState(false);
    const [taskActionLoading, setTaskActionLoading] = useState(false);
    const [notifications, setNotifications] = useState([
        { id: 1, title: "System Ready", message: "Awaiting tasks from manager queue...", type: "info", time: new Date() }
    ]);
    const [sseStatus, setSseStatus] = useState("DISCONNECTED");
    
    // Pick verification form state
    const [pickForm, setPickForm] = useState({
        scannedBinCode: "",
        scannedProductSku: "",
        quantity: 1,
        selectedItemId: ""
    });

    // Relocation/Putaway transfer form state
    const [transferForm, setTransferForm] = useState({
        sourceItemId: "",
        targetBinId: "",
        quantity: 1
    });

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });
    const esRef = useRef(null);

    useEffect(() => {
        loadActiveTask();
        connectSse();

        return () => {
            if (esRef.current) {
                esRef.current.close();
            }
        };
    }, []);

    // Load active task and populate related data
    const loadActiveTask = async () => {
        setLoading(true);
        try {
            const res = await getCurrentTask();
            if (res.data) {
                setCurrentTask(res.data);
                addNotification("Active Task Found", `Restored task ${res.data.type} from server.`, "success");
                
                // If it's a picking task and has an associated order, fetch details
                if (res.data.type === "PICKING" && res.data.sourceOrderId) {
                    fetchOrder(res.data.sourceOrderId);
                }
            } else {
                setCurrentTask(null);
                setOrderDetails(null);
            }
        } catch (err) {
            console.error("Failed to load active task:", err);
            showSnackbar("Failed to sync current task state", "error");
        } finally {
            setLoading(false);
        }
    };

    const fetchOrder = async (orderId) => {
        try {
            const res = await getOrderById(orderId);
            setOrderDetails(res.data);
            if (res.data.items && res.data.items.length > 0) {
                // Pre-select first item
                setPickForm(prev => ({
                    ...prev,
                    selectedItemId: res.data.items[0].inventoryItemId,
                    quantity: res.data.items[0].quantity
                }));
            }
        } catch (err) {
            console.error("Failed to load order items:", err);
            showSnackbar("Failed to load order picking directions", "error");
        }
    };

    // Connect to SSE stream
    const connectSse = () => {
        if (esRef.current) {
            esRef.current.close();
        }

        setSseStatus("CONNECTING");
        const token = localStorage.getItem("token");
        // Using backend URL configuration or relative proxy
        const sseUrl = `http://localhost:8080/api/v1/tasks/stream?token=${token}`;

        try {
            const es = new EventSource(sseUrl);
            esRef.current = es;

            es.addEventListener("CONNECTED", (e) => {
                setSseStatus("CONNECTED");
                try {
                    const data = JSON.parse(e.data);
                    addNotification("Radio Stream Connected", data.message || "Awaiting assignments...", "success");
                } catch {
                    addNotification("Radio Stream Connected", "Awaiting assignments...", "success");
                }
            });

            es.addEventListener("TASK_ASSIGNED", (e) => {
                try {
                    const task = JSON.parse(e.data);
                    setCurrentTask(task);
                    addNotification("New Task Assigned!", `${task.type} assigned at location: ${task.sourceLocation}`, "info");
                    showSnackbar(`New ${task.type} Task Assigned!`, "info");
                    
                    if (task.type === "PICKING" && task.sourceOrderId) {
                        fetchOrder(task.sourceOrderId);
                    }
                } catch (err) {
                    console.error("Error parsing assigned task:", err);
                }
            });

            es.onerror = () => {
                setSseStatus("ERROR");
                addNotification("Connection Dropped", "EventSource failed. Falling back to poll/refresh.", "warning");
                es.close();
            };
        } catch (err) {
            setSseStatus("ERROR");
            console.error("SSE connection setup failed:", err);
        }
    };

    const addNotification = (title, message, type = "info") => {
        setNotifications(prev => [
            {
                id: Date.now(),
                title,
                message,
                type,
                time: new Date()
            },
            ...prev.slice(0, 19) // Limit to last 20
        ]);
    };

    const handleStartTask = async () => {
        if (!currentTask) return;
        setTaskActionLoading(true);
        try {
            const res = await startTask(currentTask.taskId);
            setCurrentTask(res.data || { ...currentTask, status: "IN_PROGRESS" });
            addNotification("Task Started", `In-progress: ${currentTask.type}`, "success");
            showSnackbar("Task started! Secure scanning active.", "success");
        } catch (err) {
            showSnackbar(err.response?.data?.message || "Failed to start task", "error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    const handleCompleteTask = async () => {
        if (!currentTask) return;
        setTaskActionLoading(true);
        try {
            await completeTask(currentTask.taskId);
            addNotification("Task Completed", `Finished ${currentTask.type}. Status AVAILABLE.`, "success");
            showSnackbar("Task completed successfully!", "success");
            setCurrentTask(null);
            setOrderDetails(null);
            // Refresh to see if next task auto-assigned
            setTimeout(loadActiveTask, 1000);
        } catch (err) {
            showSnackbar(err.response?.data?.message || "Failed to mark task complete", "error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Verify picking scan
    const handleVerifyPick = async (e) => {
        e.preventDefault();
        if (!currentTask || !currentTask.sourceOrderId) return;
        
        setTaskActionLoading(true);
        try {
            await verifyAndPack({
                orderId: currentTask.sourceOrderId,
                inventoryItemId: pickForm.selectedItemId,
                scannedBinCode: pickForm.scannedBinCode,
                scannedProductSku: pickForm.scannedProductSku,
                quantity: Number(pickForm.quantity)
            });

            addNotification("Scan Success", `Verified pick of ${pickForm.scannedProductSku} from ${pickForm.scannedBinCode}`, "success");
            showSnackbar("Pick verified and item packed!", "success");

            // Reset scan fields
            setPickForm(prev => ({
                ...prev,
                scannedBinCode: "",
                scannedProductSku: ""
            }));

            // Reload order to reflect current status
            fetchOrder(currentTask.sourceOrderId);
        } catch (err) {
            addNotification("Scan Mismatch", err.response?.data?.message || "Incorrect item or bin scanned", "error");
            showSnackbar(err.response?.data?.message || "Scan verification mismatch", "error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Perform internal transfer (Relocation / Putaway)
    const handleVerifyTransfer = async (e) => {
        e.preventDefault();
        setTaskActionLoading(true);
        try {
            await transferStock({
                sourceItemId: transferForm.sourceItemId,
                targetBinId: transferForm.targetBinId,
                quantity: Number(transferForm.quantity)
            });

            addNotification("Transfer Success", `Moved item to bin: ${transferForm.targetBinId}`, "success");
            showSnackbar("Inventory transfer complete!", "success");

            // Reset fields
            setTransferForm({
                sourceItemId: "",
                targetBinId: "",
                quantity: 1
            });
        } catch (err) {
            addNotification("Transfer Error", err.response?.data?.message || "Failed to transfer item", "error");
            showSnackbar(err.response?.data?.message || "Inventory transfer failed", "error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case "URGENT": return { bg: "rgba(239, 68, 68, 0.15)", text: "#ef4444", border: "rgba(239, 68, 68, 0.3)" };
            case "HIGH": return { bg: "rgba(245, 158, 11, 0.15)", text: "#f59e0b", border: "rgba(245, 158, 11, 0.3)" };
            default: return { bg: "rgba(59, 130, 246, 0.15)", text: "#3b82f6", border: "rgba(59, 130, 246, 0.3)" };
        }
    };

    return (
        <div style={styles.consoleContainer}>
            {/* Operator Mobile Card Frame */}
            <div style={styles.mobileFrame} className="glass-panel">
                {/* Header */}
                <div style={styles.mobileHeader}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <Smartphone size={22} color="var(--accent-primary)" />
                        <span style={styles.headerText}>Radio Scanner Console</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ 
                            ...styles.sseBadge, 
                            borderColor: sseStatus === "CONNECTED" ? "#10b981" : sseStatus === "CONNECTING" ? "#f59e0b" : "#ef4444",
                            color: sseStatus === "CONNECTED" ? "#10b981" : sseStatus === "CONNECTING" ? "#f59e0b" : "#ef4444",
                            background: sseStatus === "CONNECTED" ? "rgba(16, 185, 129, 0.1)" : sseStatus === "CONNECTING" ? "rgba(245, 158, 11, 0.1)" : "rgba(239, 68, 68, 0.1)"
                        }}>
                            {sseStatus}
                        </span>
                        <button style={styles.refreshBtn} onClick={() => { loadActiveTask(); connectSse(); }}>
                            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        </button>
                    </div>
                </div>

                {/* Main Content Area */}
                <div style={styles.mobileBody}>
                    {loading ? (
                        <div style={styles.centered}>
                            <div className="spinner"></div>
                            <p style={{ marginTop: "12px", color: "var(--text-secondary)" }}>Synchronizing active task...</p>
                        </div>
                    ) : currentTask ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                            {/* ACTIVE TASK CARD */}
                            <div style={styles.taskCard}>
                                <div style={styles.cardHeader}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                        <Activity size={18} color="var(--accent-primary)" />
                                        <span style={styles.cardTitle}>Assigned Work Unit</span>
                                    </div>
                                    <span style={{
                                        ...styles.priorityBadge,
                                        ...getPriorityColor(currentTask.priority)
                                    }}>
                                        {currentTask.priority}
                                    </span>
                                </div>

                                <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
                                    <div style={styles.infoRow}>
                                        <span style={styles.infoLabel}>Task ID</span>
                                        <span style={styles.infoValueMonospace}>{currentTask.taskId.slice(0, 8)}...</span>
                                    </div>
                                    <div style={styles.infoRow}>
                                        <span style={styles.infoLabel}>Work Type</span>
                                        <span style={{ ...styles.infoValue, fontWeight: "700", color: "var(--accent-primary)" }}>{currentTask.type}</span>
                                    </div>
                                    <div style={styles.infoRow}>
                                        <span style={styles.infoLabel}>Source Rack</span>
                                        <span style={styles.infoValueHighlight}>{currentTask.sourceLocation || "DOCK_RECEIVING"}</span>
                                    </div>
                                    {currentTask.destinationLocation && (
                                        <div style={styles.infoRow}>
                                            <span style={styles.infoLabel}>Target Rack</span>
                                            <span style={styles.infoValueHighlightGreen}>{currentTask.destinationLocation}</span>
                                        </div>
                                    )}
                                    {currentTask.notes && (
                                        <div style={styles.notesBlock}>
                                            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-secondary)" }}>MANAGER INSTRUCTIONS:</span>
                                            <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#f59e0b" }}>{currentTask.notes}</p>
                                        </div>
                                    )}
                                </div>

                                {/* TASK ACTION BUTTONS */}
                                <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
                                    {currentTask.status === "ASSIGNED" ? (
                                        <button 
                                            className="btn-primary" 
                                            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px" }}
                                            onClick={handleStartTask}
                                            disabled={taskActionLoading}
                                        >
                                            <Play size={18} /> Start Work Operation
                                        </button>
                                    ) : (
                                        <button 
                                            className="btn-secondary" 
                                            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px", color: "var(--success)", borderColor: "rgba(16, 185, 129, 0.3)" }}
                                            onClick={handleCompleteTask}
                                            disabled={taskActionLoading}
                                        >
                                            <CheckCircle size={18} /> Mark Task Complete
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* WORK VERIFICATION AREA */}
                            {currentTask.status === "IN_PROGRESS" && (
                                <div style={styles.verifyCard}>
                                    <h4 style={styles.verifyHeading}>
                                        <Key size={16} color="var(--success)" /> Hardware Scan Verification
                                    </h4>

                                    {currentTask.type === "PICKING" ? (
                                        <form onSubmit={handleVerifyPick} style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
                                            {/* Picking list helper */}
                                            {orderDetails ? (
                                                <div style={styles.orderHelperBox}>
                                                    <span style={{ fontSize: "12px", fontWeight: "bold", color: "var(--accent-primary)", display: "block", marginBottom: "6px" }}>
                                                        Order Details: {orderDetails.orderNumber}
                                                    </span>
                                                    {orderDetails.items?.map((item) => (
                                                        <div 
                                                            key={item.inventoryItemId} 
                                                            style={{ 
                                                                ...styles.orderHelperItem, 
                                                                borderColor: pickForm.selectedItemId === item.inventoryItemId ? "var(--accent-primary)" : "var(--glass-border)",
                                                                background: pickForm.selectedItemId === item.inventoryItemId ? "rgba(59, 130, 246, 0.08)" : "transparent"
                                                            }}
                                                            onClick={() => setPickForm(prev => ({ ...prev, selectedItemId: item.inventoryItemId, quantity: item.quantity }))}
                                                        >
                                                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                                <span style={{ fontWeight: "600", fontSize: "13px" }}>{item.productName}</span>
                                                                <span style={{ fontWeight: "bold", color: "var(--accent-primary)", fontSize: "13px" }}>Qty: {item.quantity}</span>
                                                            </div>
                                                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px", fontSize: "11px", color: "var(--text-secondary)" }}>
                                                                <span>SKU: {item.sku}</span>
                                                                <span>Location: {item.binCode}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div style={{ fontSize: "12px", color: "var(--text-secondary)", fontStyle: "italic" }}>
                                                    Loading order items details...
                                                </div>
                                            )}

                                            <div style={styles.formGroup}>
                                                <label style={styles.formLabel}>Physical Bin Scanner Code</label>
                                                <input 
                                                    type="text" 
                                                    className="input-field"
                                                    placeholder="Scan or type rack barcode (e.g. ZONE-A-AISLE-01-BIN-005)"
                                                    value={pickForm.scannedBinCode}
                                                    onChange={(e) => setPickForm({ ...pickForm, scannedBinCode: e.target.value })}
                                                    required
                                                />
                                            </div>

                                            <div style={styles.formGroup}>
                                                <label style={styles.formLabel}>Physical Product Barcode (SKU)</label>
                                                <input 
                                                    type="text" 
                                                    className="input-field"
                                                    placeholder="Scan or type item label (e.g. APP-IP17-256-BLK)"
                                                    value={pickForm.scannedProductSku}
                                                    onChange={(e) => setPickForm({ ...pickForm, scannedProductSku: e.target.value })}
                                                    required
                                                />
                                            </div>

                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                                <div style={styles.formGroup}>
                                                    <label style={styles.formLabel}>Qty Picked</label>
                                                    <input 
                                                        type="number" 
                                                        className="input-field"
                                                        value={pickForm.quantity}
                                                        onChange={(e) => setPickForm({ ...pickForm, quantity: Number(e.target.value) })}
                                                        min="1"
                                                        required
                                                    />
                                                </div>
                                                <button 
                                                    type="submit" 
                                                    className="btn-primary" 
                                                    style={{ height: "45px", marginTop: "24px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                                                    disabled={taskActionLoading}
                                                >
                                                    <Send size={16} /> Commit Pick
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        /* Relocation and Putaway Transfer scan simulator */
                                        <form onSubmit={handleVerifyTransfer} style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
                                            <div style={styles.notesBlock}>
                                                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-secondary)" }}>TRANSFER HINT:</span>
                                                <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "var(--text-secondary)" }}>
                                                    Please scan/input the inventory item ID and the destination bin UUID. Relocate physical stocks safely.
                                                </p>
                                            </div>
                                            
                                            <div style={styles.formGroup}>
                                                <label style={styles.formLabel}>Inventory Item ID</label>
                                                <input 
                                                    type="text" 
                                                    className="input-field"
                                                    placeholder="Type or scan physical item UUID"
                                                    value={transferForm.sourceItemId}
                                                    onChange={(e) => setTransferForm({ ...transferForm, sourceItemId: e.target.value })}
                                                    required
                                                />
                                            </div>

                                            <div style={styles.formGroup}>
                                                <label style={styles.formLabel}>Target Storage Bin ID (UUID)</label>
                                                <input 
                                                    type="text" 
                                                    className="input-field"
                                                    placeholder="Type or scan target bin UUID"
                                                    value={transferForm.targetBinId}
                                                    onChange={(e) => setTransferForm({ ...transferForm, targetBinId: e.target.value })}
                                                    required
                                                />
                                            </div>

                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                                <div style={styles.formGroup}>
                                                    <label style={styles.formLabel}>Qty Moved</label>
                                                    <input 
                                                        type="number" 
                                                        className="input-field"
                                                        value={transferForm.quantity}
                                                        onChange={(e) => setTransferForm({ ...transferForm, quantity: Number(e.target.value) })}
                                                        min="1"
                                                        required
                                                    />
                                                </div>
                                                <button 
                                                    type="submit" 
                                                    className="btn-primary" 
                                                    style={{ height: "45px", marginTop: "24px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                                                    disabled={taskActionLoading}
                                                >
                                                    <ArrowRight size={16} /> Execute Move
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        /* EMPTY / WAITING FOR ASSIGNMENTS */
                        <div style={styles.emptyState}>
                            <Activity size={48} color="var(--text-secondary)" style={{ animation: "pulse 2s infinite" }} />
                            <h3 style={{ fontSize: "18px", fontWeight: "700", marginTop: "16px" }}>System Available</h3>
                            <p style={{ fontSize: "14px", color: "var(--text-secondary)", maxWidth: "250px", margin: "8px auto 0 auto", lineHeight: "1.5" }}>
                                Currently in standby mode. Real-time task triggers will stream automatically as managers dispatch them.
                            </p>
                            <button className="btn-secondary" style={{ marginTop: "20px" }} onClick={loadActiveTask}>
                                <RefreshCw size={14} style={{ marginRight: "6px" }} /> Sync Task Registry
                            </button>
                        </div>
                    )}

                    {/* ALERTS AND NOTIFICATIONS FEED */}
                    <div style={styles.feedCard}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--glass-border)", paddingBottom: "10px" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: "700" }}>
                                <Bell size={16} color="var(--accent-primary)" /> Alert Stream
                            </span>
                            <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Last 20 events</span>
                        </div>
                        <div style={styles.notificationFeed}>
                            {notifications.map((n) => (
                                <div key={n.id} style={styles.feedItem}>
                                    <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                                        {n.type === "success" ? (
                                            <Check size={16} color="#10b981" style={styles.feedIcon} />
                                        ) : n.type === "warning" ? (
                                            <AlertTriangle size={16} color="#f59e0b" style={styles.feedIcon} />
                                        ) : n.type === "error" ? (
                                            <AlertCircle size={16} color="#ef4444" style={styles.feedIcon} />
                                        ) : (
                                            <Package size={16} color="#3b82f6" style={styles.feedIcon} />
                                        )}
                                        <div>
                                            <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)", display: "block" }}>{n.title}</span>
                                            <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "var(--text-secondary)" }}>{n.message}</p>
                                        </div>
                                    </div>
                                    <span style={styles.feedTime}>{n.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            
            <Snackbar {...snackbar} onClose={() => setSnackbar({ ...snackbar, open: false })} />
        </div>
    );
}

const styles = {
    consoleContainer: {
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "16px",
        minHeight: "calc(100vh - 110px)",
        width: "100%",
        boxSizing: "border-box"
    },

    mobileFrame: {
        width: "100%",
        maxWidth: "500px",
        borderRadius: "24px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-secondary)",
        boxShadow: "0 15px 35px rgba(0, 0, 0, 0.4)",
        border: "1px solid var(--glass-border)"
    },

    mobileHeader: {
        padding: "16px 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: "1px solid var(--glass-border)",
        background: "rgba(30, 41, 59, 0.5)",
    },

    headerText: {
        fontWeight: "700",
        fontSize: "16px",
        letterSpacing: "0.5px"
    },

    sseBadge: {
        fontSize: "10px",
        fontWeight: "800",
        padding: "2px 8px",
        borderRadius: "12px",
        border: "1px solid",
        letterSpacing: "0.5px"
    },

    refreshBtn: {
        background: "rgba(255, 255, 255, 0.05)",
        border: "1px solid var(--glass-border)",
        borderRadius: "50%",
        width: "30px",
        height: "30px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        color: "var(--text-secondary)",
        transition: "all 0.2s"
    },

    mobileBody: {
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        overflowY: "auto",
        maxHeight: "calc(100vh - 200px)"
    },

    centered: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 0"
    },

    emptyState: {
        padding: "40px 20px",
        textAlign: "center",
        background: "rgba(255, 255, 255, 0.02)",
        borderRadius: "16px",
        border: "1px dashed var(--glass-border)"
    },

    taskCard: {
        padding: "16px",
        borderRadius: "16px",
        background: "rgba(255, 255, 255, 0.03)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column"
    },

    cardHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        paddingBottom: "10px"
    },

    cardTitle: {
        fontWeight: "700",
        fontSize: "14px",
        color: "var(--text-primary)"
    },

    priorityBadge: {
        fontSize: "11px",
        fontWeight: "800",
        padding: "2px 8px",
        borderRadius: "10px",
        border: "1px solid"
    },

    infoRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: "13px"
    },

    infoLabel: {
        color: "var(--text-secondary)",
        fontWeight: "500"
    },

    infoValue: {
        color: "var(--text-primary)"
    },

    infoValueMonospace: {
        fontFamily: "monospace",
        background: "rgba(255, 255, 255, 0.05)",
        padding: "2px 6px",
        borderRadius: "4px",
        fontSize: "12px",
        border: "1px solid var(--glass-border)"
    },

    infoValueHighlight: {
        fontWeight: "600",
        color: "#f59e0b",
        background: "rgba(245, 158, 11, 0.1)",
        padding: "2px 8px",
        borderRadius: "6px",
        border: "1px solid rgba(245, 158, 11, 0.2)"
    },

    infoValueHighlightGreen: {
        fontWeight: "600",
        color: "#10b981",
        background: "rgba(16, 185, 129, 0.1)",
        padding: "2px 8px",
        borderRadius: "6px",
        border: "1px solid rgba(16, 185, 129, 0.2)"
    },

    notesBlock: {
        marginTop: "8px",
        padding: "10px",
        borderRadius: "8px",
        background: "rgba(245, 158, 11, 0.05)",
        border: "1px solid rgba(245, 158, 11, 0.1)"
    },

    verifyCard: {
        padding: "16px",
        borderRadius: "16px",
        background: "rgba(16, 185, 129, 0.02)",
        border: "1px solid rgba(16, 185, 129, 0.15)",
        display: "flex",
        flexDirection: "column"
    },

    verifyHeading: {
        margin: 0,
        fontSize: "14px",
        fontWeight: "700",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        color: "#10b981",
        borderBottom: "1px solid rgba(16, 185, 129, 0.1)",
        paddingBottom: "10px"
    },

    orderHelperBox: {
        background: "rgba(255, 255, 255, 0.03)",
        border: "1px solid var(--glass-border)",
        borderRadius: "10px",
        padding: "10px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        maxHeight: "160px",
        overflowY: "auto"
    },

    orderHelperItem: {
        padding: "8px",
        borderRadius: "6px",
        border: "1px solid",
        cursor: "pointer",
        transition: "all 0.2s"
    },

    formGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "6px"
    },

    formLabel: {
        fontSize: "12px",
        color: "var(--text-secondary)",
        fontWeight: "600"
    },

    feedCard: {
        padding: "16px",
        borderRadius: "16px",
        background: "rgba(255, 255, 255, 0.01)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column"
    },

    notificationFeed: {
        marginTop: "10px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        maxHeight: "150px",
        overflowY: "auto",
        paddingRight: "4px"
    },

    feedItem: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        padding: "8px",
        background: "rgba(255, 255, 255, 0.02)",
        borderRadius: "8px",
        border: "1px solid rgba(255, 255, 255, 0.03)"
    },

    feedIcon: {
        marginTop: "2px"
    },

    feedTime: {
        fontSize: "10px",
        color: "var(--text-secondary)"
    }
};

// Add spinner styling inject
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.innerHTML = `
        .spinner {
            width: 32px;
            height: 32px;
            border: 3px solid rgba(59, 130, 246, 0.2);
            border-top-color: var(--accent-primary);
            borderRadius: 50%;
            animation: spin 1s linear infinite;
        }
        @keyframes pulse {
            0% { opacity: 0.6; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.05); }
            100% { opacity: 0.6; transform: scale(1); }
        }
    `;
    document.head.appendChild(style);
}
