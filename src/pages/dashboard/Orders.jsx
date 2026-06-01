import React, { useEffect, useState } from "react";
import { ShoppingCart, Search, Filter, Box, Plus, Trash2, Truck, Play, Ban } from "lucide-react";
import { getOrders, createOrder, updateOrderStatus } from "../../services/orderService";

const Orders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    
    const [showModal, setShowModal] = useState(false);
    const [orderForm, setOrderForm] = useState({
        orderNumber: "",
        items: [{ sku: "", quantity: 1 }]
    });

    const warehouseId = JSON.parse(localStorage.getItem("user") || "{}").warehouseId;

    useEffect(() => {
        loadData();
    }, [statusFilter, page, search]);

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await getOrders({
                status: statusFilter || undefined,
                page,
                size: 10,
                search: search || undefined
            });
            setOrders(res.data?.content || res.data || []);
            setTotalPages(res.data?.page?.totalPages !== undefined ? res.data.page.totalPages : (res.data?.totalPages || 1));
        } catch (err) {
            console.error("Failed to load orders", err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateOrder = async () => {
        try {
            if (!orderForm.orderNumber) return alert("Order number is required");
            if (orderForm.items.some(i => !i.sku || !i.quantity || i.quantity < 1)) return alert("Invalid items");
            
            await createOrder({
                orderNumber: orderForm.orderNumber,
                warehouseId,
                items: orderForm.items
            });
            setShowModal(false);
            setOrderForm({ orderNumber: "", items: [{ sku: "", quantity: 1 }] });
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to create order");
        }
    };

    const handleUpdateStatus = async (orderId, newStatus) => {
        try {
            await updateOrderStatus(orderId, newStatus);
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || `Failed to update status to ${newStatus}`);
        }
    };

    const addItem = () => setOrderForm({ ...orderForm, items: [...orderForm.items, { sku: "", quantity: 1 }] });
    const removeItem = (idx) => setOrderForm({ ...orderForm, items: orderForm.items.filter((_, i) => i !== idx) });
    const updateItem = (idx, field, val) => {
        const newItems = [...orderForm.items];
        newItems[idx][field] = val;
        setOrderForm({ ...orderForm, items: newItems });
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "PENDING": return { background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" };
            case "PICKING": return { background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" };
            case "PROCESSING": return { background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" };
            case "PICKED": return { background: "rgba(217, 119, 6, 0.15)", color: "#fbbf24" };
            case "PACKED": return { background: "rgba(139, 92, 246, 0.15)", color: "#c084fc" };
            case "SHIPPED": return { background: "rgba(16, 185, 129, 0.1)", color: "#10b981" };
            case "DELIVERED": return { background: "rgba(16, 185, 129, 0.1)", color: "#10b981" };
            case "CANCELLED": return { background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" };
            default: return { background: "rgba(255, 255, 255, 0.05)", color: "var(--text-secondary)" };
        }
    };

    const filteredOrders = (Array.isArray(orders) ? orders : []).filter((o) =>
        o.id.toLowerCase().includes(search.toLowerCase()) || 
        (o.orderNumber && o.orderNumber.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Outbound Orders</h1>
                    <p style={styles.subtitle}>Manage customer orders and fulfillment status.</p>
                </div>
                <button className="btn-primary" style={styles.addBtn} onClick={() => setShowModal(true)}>
                    <Plus size={18} /> Create Order
                </button>
            </div>

            <div className="glass-panel" style={styles.mainCard}>
                <div style={styles.toolbar}>
                    <div style={styles.searchWrapper}>
                        <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                        <input
                            className="input-field"
                            placeholder="Search by Order ID..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                            style={styles.searchInput}
                        />
                    </div>
                    
                    <div style={styles.filterWrapper}>
                        <Filter size={18} color="var(--text-secondary)" style={styles.filterIcon} />
                        <select
                            className="input-field"
                            value={statusFilter}
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
                            style={styles.filterSelect}
                        >
                            <option value="">All Statuses</option>
                            <option value="PENDING">PENDING</option>
                            <option value="PICKING">PICKING</option>
                            <option value="PROCESSING">PROCESSING</option>
                            <option value="PICKED">PICKED</option>
                            <option value="PACKED">PACKED</option>
                            <option value="SHIPPED">SHIPPED</option>
                            <option value="DELIVERED">DELIVERED</option>
                            <option value="CANCELLED">CANCELLED</option>
                        </select>
                    </div>
                </div>

                <div style={styles.tableWrapper}>
                    {loading ? (
                        <div style={{textAlign:'center', padding:'40px', color:'var(--text-secondary)'}}>Loading orders...</div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Order ID</th>
                                    <th style={styles.th}>Date</th>
                                    <th style={styles.th}>Items</th>
                                    <th style={styles.th}>Total (₹)</th>
                                    <th style={styles.th}>Status</th>
                                    <th style={styles.th}>Staged Location</th>
                                    <th style={styles.th}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" style={styles.emptyState}>No outbound orders found.</td>
                                    </tr>
                                ) : (
                                    filteredOrders.map((o) => (
                                        <tr key={o.id} style={styles.tr}>
                                            <td style={styles.td}>
                                                <span style={styles.idBadge}>{o.orderNumber || o.id.substring(0, 8).toUpperCase() + '...'}</span>
                                            </td>
                                            <td style={styles.td}>
                                                {new Date(o.createdAt || Date.now()).toLocaleDateString()}
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
                                                    <Box size={14} color="var(--text-secondary)"/>
                                                    <span>{o.items?.length || 0} items</span>
                                                </div>
                                            </td>
                                            <td style={{...styles.td, fontWeight:'600'}}>
                                                ₹{(o.totalAmount || 0).toLocaleString()}
                                            </td>
                                            <td style={styles.td}>
                                                <span style={{...styles.statusBadge, ...getStatusStyle(o.status)}}>
                                                    {o.status}
                                                </span>
                                            </td>
                                            <td style={styles.td}>
                                                <span style={styles.locationBadge}>
                                                    {o.currentLocation || "N/A"}
                                                </span>
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                                    {o.status === "PENDING" && (
                                                        <button 
                                                            className="btn-primary" 
                                                            style={styles.actionBtnSuccess}
                                                            onClick={() => handleUpdateStatus(o.id, "PICKING")}
                                                            title="Release order to operators for picking"
                                                        >
                                                            <Play size={12} /> Release
                                                        </button>
                                                    )}
                                                    {o.status === "PACKED" && (
                                                        <button 
                                                            className="btn-primary" 
                                                            style={styles.actionBtnPrimary}
                                                            onClick={() => handleUpdateStatus(o.id, "SHIPPED")}
                                                            title="Mark order as shipped"
                                                        >
                                                            <Truck size={12} /> Ship
                                                        </button>
                                                    )}
                                                    {(o.status === "PENDING" || o.status === "PICKING" || o.status === "PICKED" || o.status === "PACKED") && (
                                                        <button 
                                                            className="btn-secondary" 
                                                            style={styles.actionBtnDanger}
                                                            onClick={() => handleUpdateStatus(o.id, "CANCELLED")}
                                                            title="Cancel order and release reserved stock"
                                                        >
                                                            <Ban size={12} /> Cancel
                                                        </button>
                                                    )}
                                                    {!(o.status === "PENDING" || o.status === "PICKING" || o.status === "PICKED" || o.status === "PACKED") && (
                                                        <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontStyle: "italic" }}>
                                                            None
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                    {!loading && filteredOrders.length > 0 && (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)'}}>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
                            <span style={{color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500'}}>Page {page + 1} of {Math.max(1, totalPages)}</span>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                        </div>
                    )}
                </div>
            </div>

            {showModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{...styles.modal, maxWidth: '500px'}}>
                        <h3 style={{marginBottom: '20px'}}>Create Outbound Order</h3>
                        <div style={{display:'flex', flexDirection:'column', gap:'16px'}}>
                            <div>
                                <label style={styles.label}>Order Number (Reference)</label>
                                <input className="input-field" placeholder="e.g. ORD-1234" value={orderForm.orderNumber} onChange={e => setOrderForm({...orderForm, orderNumber: e.target.value})} />
                            </div>
                            
                            <div>
                                <label style={styles.label}>Line Items</label>
                                {orderForm.items.map((item, idx) => (
                                    <div key={idx} style={{display:'flex', gap:'10px', marginBottom:'10px'}}>
                                        <input className="input-field" placeholder="Product SKU" style={{flex: 2}} value={item.sku} onChange={e => updateItem(idx, 'sku', e.target.value)} />
                                        <input type="number" className="input-field" placeholder="Qty" min="1" style={{flex: 1}} value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value === "" ? "" : parseInt(e.target.value))} />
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
                            <button className="btn-primary" onClick={handleCreateOrder}>Reserve Stock</button>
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
    locationBadge: { background: "rgba(59, 130, 246, 0.08)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "12px", border: "1px solid rgba(59, 130, 246, 0.2)", color: "#93c5fd" },
    actionBtnSuccess: { display: "flex", alignItems: "center", gap: "4px", padding: "6px 12px", fontSize: "12px", background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.3)", color: "#34d399", borderRadius: "8px", cursor: "pointer", fontWeight: "700" },
    actionBtnPrimary: { display: "flex", alignItems: "center", gap: "4px", padding: "6px 12px", fontSize: "12px", background: "rgba(59, 130, 246, 0.15)", border: "1px solid rgba(59, 130, 246, 0.3)", color: "#60a5fa", borderRadius: "8px", cursor: "pointer", fontWeight: "700" },
    actionBtnDanger: { display: "flex", alignItems: "center", gap: "4px", padding: "6px 12px", fontSize: "12px", background: "rgba(239, 68, 68, 0.12)", border: "1px solid rgba(239, 68, 68, 0.25)", color: "#f87171", borderRadius: "8px", cursor: "pointer", fontWeight: "700" },
    
    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" },
    label: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" }
};

export default Orders;