import React, { useEffect, useState } from "react";
import { Truck, Search, Filter, ClipboardList, Plus, Trash2 } from "lucide-react";
import { getPurchaseOrders, createPurchaseOrder } from "../../services/purchaseOrderService";

const Purchase = () => {
    const [purchaseOrders, setPurchaseOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    
    const [showModal, setShowModal] = useState(false);
    const [poForm, setPoForm] = useState({
        supplierId: "",
        items: [{ sku: "", quantity: 1, unitCost: 0 }]
    });

    const warehouseId = JSON.parse(localStorage.getItem("user") || "{}").warehouseId;

    useEffect(() => {
        loadData();
    }, [statusFilter]);

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await getPurchaseOrders(statusFilter || undefined);
            setPurchaseOrders(res.data || []);
        } catch (err) {
            console.error("Failed to load purchase orders", err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreatePO = async () => {
        try {
            if (!poForm.supplierId) return alert("Supplier ID is required");
            if (poForm.items.some(i => !i.sku || i.quantity < 1 || i.unitCost <= 0)) return alert("Invalid items data. Ensure SKU, Qty, and Cost are set.");
            
            await createPurchaseOrder({
                supplierId: poForm.supplierId,
                warehouseId,
                items: poForm.items
            });
            setShowModal(false);
            setPoForm({ supplierId: "", items: [{ sku: "", quantity: 1, unitCost: 0 }] });
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to create purchase order");
        }
    };

    const addItem = () => setPoForm({ ...poForm, items: [...poForm.items, { sku: "", quantity: 1, unitCost: 0 }] });
    const removeItem = (idx) => setPoForm({ ...poForm, items: poForm.items.filter((_, i) => i !== idx) });
    const updateItem = (idx, field, val) => {
        const newItems = [...poForm.items];
        newItems[idx][field] = val;
        setPoForm({ ...poForm, items: newItems });
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "PLACED": return { background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" };
            case "PARTIAL": return { background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" };
            case "RECEIVED": return { background: "rgba(16, 185, 129, 0.1)", color: "#10b981" };
            case "CANCELLED": return { background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" };
            default: return { background: "rgba(255, 255, 255, 0.05)", color: "var(--text-secondary)" };
        }
    };

    const filteredPOs = purchaseOrders.filter((po) =>
        po.id.toLowerCase().includes(search.toLowerCase()) || 
        (po.supplierId && po.supplierId.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Purchase Orders</h1>
                    <p style={styles.subtitle}>Manage inbound stock and supplier expectations.</p>
                </div>
                <button className="btn-primary" style={styles.addBtn} onClick={() => setShowModal(true)}>
                    <Plus size={18} /> Create PO
                </button>
            </div>

            <div className="glass-panel" style={styles.mainCard}>
                <div style={styles.toolbar}>
                    <div style={styles.searchWrapper}>
                        <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                        <input
                            className="input-field"
                            placeholder="Search by PO ID or Supplier..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={styles.searchInput}
                        />
                    </div>
                    
                    <div style={styles.filterWrapper}>
                        <Filter size={18} color="var(--text-secondary)" style={styles.filterIcon} />
                        <select
                            className="input-field"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            style={styles.filterSelect}
                        >
                            <option value="">All Statuses</option>
                            <option value="PLACED">PLACED</option>
                            <option value="PARTIAL">PARTIAL</option>
                            <option value="RECEIVED">RECEIVED</option>
                            <option value="CANCELLED">CANCELLED</option>
                        </select>
                    </div>
                </div>

                <div style={styles.tableWrapper}>
                    {loading ? (
                        <div style={{textAlign:'center', padding:'40px', color:'var(--text-secondary)'}}>Loading purchase orders...</div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>PO ID</th>
                                    <th style={styles.th}>Date</th>
                                    <th style={styles.th}>Supplier</th>
                                    <th style={styles.th}>Expected Items</th>
                                    <th style={styles.th}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPOs.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" style={styles.emptyState}>No inbound purchase orders found.</td>
                                    </tr>
                                ) : (
                                    filteredPOs.map((po) => (
                                        <tr key={po.id} style={styles.tr}>
                                            <td style={styles.td}>
                                                <span style={styles.idBadge}>{po.id.substring(0, 8).toUpperCase()}...</span>
                                            </td>
                                            <td style={styles.td}>
                                                {new Date(po.createdAt || Date.now()).toLocaleDateString()}
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{display:'flex', alignItems:'center', gap:'6px', fontWeight:'500'}}>
                                                    <Truck size={14} color="var(--text-secondary)"/>
                                                    <span>{po.supplierId || "Unknown Supplier"}</span>
                                                </div>
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
                                                    <ClipboardList size={14} color="var(--text-secondary)"/>
                                                    <span>{po.lines?.length || 0} unique SKUs</span>
                                                </div>
                                            </td>
                                            <td style={styles.td}>
                                                <span style={{...styles.statusBadge, ...getStatusStyle(po.status)}}>
                                                    {po.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {showModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{...styles.modal, maxWidth: '600px'}}>
                        <h3 style={{marginBottom: '20px'}}>Create Purchase Order</h3>
                        <div style={{display:'flex', flexDirection:'column', gap:'16px'}}>
                            <div>
                                <label style={styles.label}>Supplier ID</label>
                                <input className="input-field" placeholder="e.g. SUP-8821" value={poForm.supplierId} onChange={e => setPoForm({...poForm, supplierId: e.target.value})} />
                            </div>
                            
                            <div>
                                <label style={styles.label}>Expected Line Items</label>
                                {poForm.items.map((item, idx) => (
                                    <div key={idx} style={{display:'flex', gap:'10px', marginBottom:'10px'}}>
                                        <input className="input-field" placeholder="Product SKU" style={{flex: 2}} value={item.sku} onChange={e => updateItem(idx, 'sku', e.target.value)} />
                                        <input type="number" className="input-field" placeholder="Qty" min="1" style={{flex: 1}} value={item.quantity} onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value))} />
                                        <input type="number" className="input-field" placeholder="Unit Cost (₹)" min="0.01" step="0.01" style={{flex: 1.5}} value={item.unitCost} onChange={e => updateItem(idx, 'unitCost', parseFloat(e.target.value))} />
                                        <button className="btn-secondary" style={{padding:'10px'}} onClick={() => removeItem(idx)}><Trash2 size={16} color="#ef4444" /></button>
                                    </div>
                                ))}
                                <button className="btn-secondary" style={{width:'100%', padding:'10px'}} onClick={addItem}>
                                    <Plus size={16} /> Add Another SKU
                                </button>
                            </div>
                        </div>
                        <div style={{display:'flex', gap:'10px', marginTop:'24px', justifyContent:'flex-end'}}>
                            <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleCreatePO}>Submit PO</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const styles = {
    container: { display: "flex", flexDirection: "column", gap: "24px" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" },
    title: { fontSize: "28px", fontWeight: "700", marginBottom: "4px" },
    subtitle: { color: "var(--text-secondary)", fontSize: "15px" },
    addBtn: { display: "flex", alignItems: "center", gap: "8px", padding: "10px 20px" },

    mainCard: { padding: "0", display: "flex", flexDirection: "column" },
    toolbar: { display: "flex", gap: "16px", flexWrap: "wrap", padding: "20px" },
    searchWrapper: { position: "relative", flex: "1 1 300px" },
    searchIcon: { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" },
    searchInput: { paddingLeft: "38px", width: "100%" },
    filterWrapper: { position: "relative", flex: "1 1 200px" },
    filterIcon: { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" },
    filterSelect: { paddingLeft: "38px", width: "100%", appearance: "none" },

    tableWrapper: { overflowX: "auto", padding: "0 20px 20px 20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },
    
    idBadge: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px", border: "1px solid var(--glass-border)" },
    statusBadge: { padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", display: "inline-flex" },
    
    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" },
    label: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" }
};

export default Purchase;