import React, { useEffect, useState } from "react";
import { Package, Plus, Search, Layers, Activity, FileText, BarChart3, AlertTriangle, ArrowUpRight, ArrowDownRight, X } from "lucide-react";
import {
    getProducts,
    getGlobalSummary,
    getTransactionHistory,
    getLowStockReport,
    createProduct,
    getCategories,
    createCategory
} from "../../services/inventoryService";

import Card from "../../components/ui/Card";
import DynamicForm from "../../components/DynamicForm";

const Inventory = () => {
    const [activeTab, setActiveTab] = useState("PRODUCTS");
    
    const [products, setProducts] = useState([]);
    const [summary, setSummary] = useState([]);
    const [logs, setLogs] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const [search, setSearch] = useState("");
    const [showProductModal, setShowProductModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);

    const [kpis, setKpis] = useState({ totalValue: 0, lowStock: 0, totalSkus: 0 });

    const [productForm, setProductForm] = useState({
        name: "", sku: "", description: "", sellingPrice: 0, costPrice: 0,
        uom: "PCS", weight: 1, length: 10, width: 10, height: 10, barcode: "", categoryId: ""
    });

    const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });

    useEffect(() => { loadData(); }, [activeTab]);

    const loadData = async () => {
        setLoading(true);
        try {
            if (activeTab === "PRODUCTS") {
                const [prodRes, catRes] = await Promise.all([getProducts(), getCategories()]);
                setProducts(prodRes.data?.content || []);
                setCategories(catRes.data?.content || []);
            } else if (activeTab === "SUMMARY") {
                const [summaryRes, lowStockRes] = await Promise.all([
                    getGlobalSummary({ size: 100 }),
                    getLowStockReport({ threshold: 20 })
                ]);
                const summaryData = summaryRes.data?.content || [];
                setSummary(summaryData);
                
                let val = 0;
                summaryData.forEach(item => val += (item.totalInventoryValue || 0));
                
                setKpis({ totalSkus: summaryData.length, totalValue: val, lowStock: lowStockRes.data?.content?.length || 0 });
            } else if (activeTab === "LOGS") {
                const res = await getTransactionHistory({ size: 50 });
                setLogs(res.data?.content || []);
            }
        } catch (err) {
            console.error("Failed to load inventory data", err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateProduct = async () => {
        try {
            await createProduct(productForm);
            setShowProductModal(false);
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to create product");
        }
    };

    const handleCreateCategory = async () => {
        try {
            await createCategory(categoryForm);
            setShowCategoryModal(false);
            const catRes = await getCategories();
            setCategories(catRes.data?.content || []);
        } catch (err) {
            alert("Failed to create category");
        }
    };

    const TABS = [
        { id: "PRODUCTS", label: "Product Catalog", icon: <Package size={16} /> },
        { id: "SUMMARY", label: "Inventory Summary", icon: <BarChart3 size={16} /> },
        { id: "LOGS", label: "Audit Logs", icon: <Activity size={16} /> }
    ];

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Inventory Management</h1>
                    <p style={styles.subtitle}>Track products, view summaries, and audit stock movements.</p>
                </div>
                {activeTab === "PRODUCTS" && (
                    <div style={{display:'flex', gap:'12px'}}>
                        <button className="btn-secondary" style={styles.addBtn} onClick={() => setShowCategoryModal(true)}>
                            <Plus size={18} /> New Category
                        </button>
                        <button className="btn-primary" style={styles.addBtn} onClick={() => setShowProductModal(true)}>
                            <Plus size={18} /> Add Product
                        </button>
                    </div>
                )}
            </div>

            <div style={styles.tabs}>
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        style={{
                            ...styles.tab,
                            background: activeTab === tab.id ? "rgba(59, 130, 246, 0.15)" : "transparent",
                            color: activeTab === tab.id ? "var(--accent-primary)" : "var(--text-secondary)",
                            borderBottom: activeTab === tab.id ? "2px solid var(--accent-primary)" : "2px solid transparent"
                        }}
                        onClick={() => { setActiveTab(tab.id); setSearch(""); }}
                    >
                        {tab.icon} {tab.label}
                    </button>
                ))}
            </div>

            {/* TAB CONTENT: PRODUCTS */}
            {activeTab === "PRODUCTS" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.toolbar}>
                        <div style={styles.searchWrapper}>
                            <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                            <input className="input-field" placeholder="Search catalog..." value={search} onChange={(e) => setSearch(e.target.value)} style={styles.searchInput} />
                        </div>
                    </div>
                    <div style={styles.tableWrapper}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>SKU</th>
                                    <th style={styles.th}>Name</th>
                                    <th style={styles.th}>Selling Price</th>
                                    <th style={styles.th}>Category</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? <tr><td colSpan="4" style={styles.emptyState}>Loading products...</td></tr> :
                                 products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase())).map(p => (
                                    <tr key={p.id} style={styles.tr}>
                                        <td style={styles.td}><span style={styles.skuBadge}>{p.sku}</span></td>
                                        <td style={{...styles.td, fontWeight: '500'}}>{p.name}</td>
                                        <td style={{...styles.td, color:'var(--success)', fontWeight:'600'}}>₹{p.sellingPrice}</td>
                                        <td style={styles.td}>{p.categoryName || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB CONTENT: SUMMARY */}
            {activeTab === "SUMMARY" && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
                    <div style={styles.kpiRow}>
                        <Card><div style={styles.kpiInner}><div style={styles.kpiIconWrapper}><Layers size={24} color="#3b82f6" /></div><div><p style={styles.kpiTitle}>Stocked SKUs</p><h3 style={styles.kpiValue}>{kpis.totalSkus}</h3></div></div></Card>
                        <Card><div style={styles.kpiInner}><div style={{...styles.kpiIconWrapper, background:'rgba(16, 185, 129, 0.1)'}}><FileText size={24} color="#10b981" /></div><div><p style={styles.kpiTitle}>Total Inventory Value</p><h3 style={styles.kpiValue}>₹{kpis.totalValue.toLocaleString()}</h3></div></div></Card>
                        <Card><div style={styles.kpiInner}><div style={{...styles.kpiIconWrapper, background:'rgba(245, 158, 11, 0.1)'}}><AlertTriangle size={24} color="#f59e0b" /></div><div><p style={styles.kpiTitle}>Low Stock Alerts</p><h3 style={{...styles.kpiValue, color: kpis.lowStock > 0 ? '#f59e0b' : 'inherit'}}>{kpis.lowStock}</h3></div></div></Card>
                    </div>
                    <div className="glass-panel" style={styles.mainCard}>
                        <div style={styles.tableWrapper}>
                            <table style={styles.table}>
                                <thead><tr><th style={styles.th}>SKU</th><th style={styles.th}>Product Name</th><th style={styles.th}>Physical Qty</th><th style={styles.th}>Reserved</th><th style={styles.th}>Available</th><th style={styles.th}>Total Value</th></tr></thead>
                                <tbody>
                                    {loading ? <tr><td colSpan="6" style={styles.emptyState}>Loading summary...</td></tr> : 
                                     summary.length === 0 ? <tr><td colSpan="6" style={styles.emptyState}>No data found</td></tr> :
                                     summary.map(s => (
                                         <tr key={s.sku} style={styles.tr}>
                                             <td style={styles.td}><span style={styles.skuBadge}>{s.sku}</span></td>
                                             <td style={{...styles.td, fontWeight: '500'}}>{s.productName}</td>
                                             <td style={styles.td}>{s.totalPhysicalQuantity || 0}</td>
                                             <td style={{...styles.td, color: '#f59e0b'}}>{s.totalReservedQuantity || 0}</td>
                                             <td style={{...styles.td, color: '#10b981', fontWeight: 'bold'}}>{s.totalAvailableQuantity || 0}</td>
                                             <td style={styles.td}>₹{(s.totalInventoryValue || 0).toLocaleString()}</td>
                                         </tr>
                                     ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT: LOGS */}
            {activeTab === "LOGS" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.tableWrapper}>
                        <table style={styles.table}>
                            <thead><tr><th style={styles.th}>Date & Time</th><th style={styles.th}>Type</th><th style={styles.th}>SKU</th><th style={styles.th}>Qty Change</th><th style={styles.th}>Bin</th><th style={styles.th}>Performed By</th></tr></thead>
                            <tbody>
                                {loading ? <tr><td colSpan="6" style={styles.emptyState}>Loading logs...</td></tr> :
                                 logs.length === 0 ? <tr><td colSpan="6" style={styles.emptyState}>No audit logs found</td></tr> :
                                 logs.map(log => {
                                     const isPositive = log.quantityChange > 0;
                                     return (
                                         <tr key={log.transactionId} style={styles.tr}>
                                             <td style={styles.td}><div style={{fontSize: '12px', color: 'var(--text-secondary)'}}>{new Date(log.timestamp).toLocaleString()}</div></td>
                                             <td style={styles.td}><span style={styles.catBadge}>{log.type}</span></td>
                                             <td style={{...styles.td, fontWeight: '500'}}>{log.sku}</td>
                                             <td style={styles.td}><div style={{display:'flex', alignItems:'center', gap:'4px', color: isPositive ? '#10b981' : '#ef4444', fontWeight:'bold'}}>{isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(log.quantityChange)}</div></td>
                                             <td style={styles.td}>{log.binCode || '-'}</td>
                                             <td style={styles.td}>{log.performedBy}</td>
                                         </tr>
                                     );
                                 })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* MODALS */}
            {showCategoryModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={styles.modal}>
                        <DynamicForm
                            config={{
                                title: "Create Category", submitLabel: "Create",
                                fields: [
                                    { label: "Category Name", type: "text", value: categoryForm.name, onChange: (v) => setCategoryForm({...categoryForm, name: v}) },
                                    { label: "Description", type: "text", value: categoryForm.description, onChange: (v) => setCategoryForm({...categoryForm, description: v}) }
                                ]
                            }}
                            onSubmit={handleCreateCategory}
                            onCancel={() => setShowCategoryModal(false)}
                        />
                    </div>
                </div>
            )}

            {showProductModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{...styles.modal, maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto'}}>
                        <h3 style={{marginBottom: '20px'}}>Add Product</h3>
                        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px'}}>
                            <div><label style={styles.label}>Name</label><input className="input-field" value={productForm.name} onChange={e => setProductForm({...productForm, name: e.target.value})} /></div>
                            <div><label style={styles.label}>SKU</label><input className="input-field" value={productForm.sku} onChange={e => setProductForm({...productForm, sku: e.target.value})} /></div>
                            <div><label style={styles.label}>Category</label>
                                <select className="input-field" style={{appearance:'none'}} value={productForm.categoryId} onChange={e => setProductForm({...productForm, categoryId: e.target.value})}>
                                    <option value="">Select Category</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div><label style={styles.label}>UOM</label>
                                <select className="input-field" style={{appearance:'none'}} value={productForm.uom} onChange={e => setProductForm({...productForm, uom: e.target.value})}>
                                    <option value="PCS">PCS</option><option value="BOX">BOX</option><option value="KG">KG</option>
                                </select>
                            </div>
                            <div><label style={styles.label}>Selling Price (₹)</label><input type="number" className="input-field" value={productForm.sellingPrice} onChange={e => setProductForm({...productForm, sellingPrice: e.target.value})} /></div>
                            <div><label style={styles.label}>Cost Price (₹)</label><input type="number" className="input-field" value={productForm.costPrice} onChange={e => setProductForm({...productForm, costPrice: e.target.value})} /></div>
                            <div><label style={styles.label}>Weight (KG)</label><input type="number" className="input-field" value={productForm.weight} onChange={e => setProductForm({...productForm, weight: e.target.value})} /></div>
                            <div><label style={styles.label}>Barcode</label><input className="input-field" value={productForm.barcode} onChange={e => setProductForm({...productForm, barcode: e.target.value})} /></div>
                        </div>
                        <div style={{display:'flex', gap:'10px', marginTop:'24px', justifyContent:'flex-end'}}>
                            <button className="btn-secondary" onClick={() => setShowProductModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleCreateProduct}>Create Product</button>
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
    
    tabs: { display: "flex", overflowX: "auto", borderBottom: "1px solid var(--glass-border)", gap: "8px" },
    tab: { display: "flex", alignItems: "center", gap: "8px", padding: "14px 24px", border: "none", cursor: "pointer", fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", transition: "all 0.2s", borderRadius: "8px 8px 0 0" },

    kpiRow: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" },
    kpiInner: { display: "flex", alignItems: "center", gap: "16px" },
    kpiIconWrapper: { width: "48px", height: "48px", borderRadius: "12px", background: "rgba(59, 130, 246, 0.1)", display: "flex", justifyContent: "center", alignItems: "center" },
    kpiTitle: { fontSize: "13px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "4px" },
    kpiValue: { fontSize: "28px", fontWeight: "800", letterSpacing: "-0.5px" },

    mainCard: { display: "flex", flexDirection: "column", padding: "0" },
    toolbar: { display: "flex", gap: "16px", flexWrap: "wrap", padding: "20px" },
    searchWrapper: { position: "relative", flex: "1 1 300px" },
    searchIcon: { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" },
    searchInput: { paddingLeft: "38px", width: "100%" },

    tableWrapper: { overflowX: "auto", padding: "0 20px 20px 20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },
    
    skuBadge: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px", border: "1px solid var(--glass-border)" },
    catBadge: { background: "rgba(139, 92, 246, 0.1)", color: "#c084fc", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600" },
    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%", maxWidth: "400px" },
    label: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" }
};

export default Inventory;