import React, { useEffect, useState } from "react";
import { Package, Plus, Search, Layers, Activity, FileText, BarChart3, AlertTriangle, ArrowUpRight, ArrowDownRight, X, Edit2, Trash2, FolderTree, Barcode } from "lucide-react";
import { PrivateAPI } from "../../services/api";
import {
    getProducts,
    getGlobalSummary,
    getTransactionHistory,
    getLowStockReport,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
} from "../../services/inventoryService";
import { getWarehouseLayout } from "../../services/warehouseService";

import Card from "../../components/ui/Card";
import DynamicForm from "../../components/DynamicForm";

const Inventory = () => {
    const [activeTab, setActiveTab] = useState("PRODUCTS");
    
    const [products, setProducts] = useState([]);
    const [summary, setSummary] = useState([]);
    const [logs, setLogs] = useState([]);
    const [categories, setCategories] = useState([]);
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [categoryPage, setCategoryPage] = useState(0);
    const [totalCategoryPages, setTotalCategoryPages] = useState(1);
    const [paginatedCategories, setPaginatedCategories] = useState([]);

    const [summaryPage, setSummaryPage] = useState(0);
    const [totalSummaryPages, setTotalSummaryPages] = useState(1);

    const [logsPage, setLogsPage] = useState(0);
    const [totalLogsPages, setTotalLogsPages] = useState(1);
    
    const [search, setSearch] = useState("");
    const [showProductModal, setShowProductModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);

    const [kpis, setKpis] = useState({ totalValue: 0, lowStock: 0, totalSkus: 0 });

    const [barcodeSku, setBarcodeSku] = useState("");
    const [barcodeLoading, setBarcodeLoading] = useState(false);
    const [barcodeUrl, setBarcodeUrl] = useState(null);

    const [productForm, setProductForm] = useState({
        name: "", sku: "", description: "", sellingPrice: 0, costPrice: 0,
        uom: "PCS", weight: 1, length: 10, width: 10, height: 10, barcode: "", categoryId: "",
        minThreshold: 10, minReplenishThreshold: 5, maxPickFaceCapacity: 50, maxThreshold: 1000,
        isSerialized: false, isBatchTracked: false
    });

    const [categoryForm, setCategoryForm] = useState({ 
        name: "", description: "", parentCategoryId: "", preferredZoneId: "" 
    });

    useEffect(() => { 
        if (activeTab === "PRODUCTS") setPage(0);
        else if (activeTab === "CATEGORIES") setCategoryPage(0);
        else if (activeTab === "SUMMARY") setSummaryPage(0);
        else if (activeTab === "LOGS") setLogsPage(0);
    }, [activeTab]);

    useEffect(() => { loadData(); }, [activeTab, page, categoryPage, summaryPage, logsPage, search]);

    const loadData = async () => {
        setLoading(true);
        try {
            if (activeTab === "PRODUCTS") {
                const [prodRes, catRes, layoutRes] = await Promise.all([
                    getProducts({ page, size: 10, search }),
                    getCategories({ size: 1000 }),
                    getWarehouseLayout()
                ]);
                setProducts(prodRes.data?.content || []);
                setTotalPages(prodRes.data?.page?.totalPages !== undefined ? prodRes.data.page.totalPages : (prodRes.data?.totalPages || 1));
                setCategories(catRes.data?.content || []);
                setZones(layoutRes?.zones || []);
            } else if (activeTab === "CATEGORIES") {
                const [catPageRes, catRes, layoutRes] = await Promise.all([
                    getCategories({ page: categoryPage, size: 10 }),
                    getCategories({ size: 1000 }),
                    getWarehouseLayout()
                ]);
                setPaginatedCategories(catPageRes.data?.content || []);
                setTotalCategoryPages(catPageRes.data?.page?.totalPages !== undefined ? catPageRes.data.page.totalPages : (catPageRes.data?.totalPages || 1));
                setCategories(catRes.data?.content || []);
                setZones(layoutRes?.zones || []);
            } else if (activeTab === "SUMMARY") {
                const [summaryRes, lowStockRes, fullSummaryRes] = await Promise.all([
                    getGlobalSummary({ page: summaryPage, size: 10 }),
                    getLowStockReport({ threshold: 20 }),
                    getGlobalSummary({ size: 1000 })
                ]);
                const summaryData = summaryRes.data?.content || [];
                setSummary(summaryData);
                setTotalSummaryPages(summaryRes.data?.page?.totalPages !== undefined ? summaryRes.data.page.totalPages : (summaryRes.data?.totalPages || 1));
                
                const fullSummaryData = fullSummaryRes.data?.content || [];
                let val = 0;
                fullSummaryData.forEach(item => val += (item.totalInventoryValue || 0));
                
                setKpis({ totalSkus: fullSummaryData.length, totalValue: val, lowStock: lowStockRes.data?.content?.length || 0 });
            } else if (activeTab === "LOGS") {
                const res = await getTransactionHistory({ page: logsPage, size: 15 });
                setLogs(res.data?.content || []);
                setTotalLogsPages(res.data?.page?.totalPages !== undefined ? res.data.page.totalPages : (res.data?.totalPages || 1));
            }
        } catch (err) {
            console.error("Failed to load inventory data", err);
        } finally {
            setLoading(false);
        }
    };

    const handleShowBarcode = async (sku) => {
        setBarcodeSku(sku);
        setBarcodeLoading(true);
        try {
            const res = await PrivateAPI.get(`/barcode/product/${sku}`, { responseType: 'blob' });
            const blobUrl = URL.createObjectURL(res.data);
            setBarcodeUrl(blobUrl);
        } catch (err) {
            alert("Failed to load barcode");
        } finally {
            setBarcodeLoading(false);
        }
    };

    const [editingProductId, setEditingProductId] = useState(null);
    const [editingCategoryId, setEditingCategoryId] = useState(null);

    const handleCreateProduct = async () => {
        try {
            if (editingProductId) {
                await updateProduct(editingProductId, productForm);
                setEditingProductId(null);
            } else {
                await createProduct(productForm);
            }
            setShowProductModal(false);
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to save product");
        }
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm("Are you sure you want to deactivate this product?")) return;
        try {
            await deleteProduct(id);
            loadData();
        } catch (err) {
            alert("Failed to delete product");
        }
    };

    const handleCreateCategory = async () => {
        try {
            const payload = {
                ...categoryForm,
                parentCategoryId: categoryForm.parentCategoryId?.trim() || null,
                preferredZoneId: categoryForm.preferredZoneId?.trim() || null
            };
            if (editingCategoryId) {
                await updateCategory(editingCategoryId, payload);
                setEditingCategoryId(null);
            } else {
                await createCategory(payload);
            }
            setShowCategoryModal(false);
            loadData();
        } catch (err) {
            alert("Failed to save category");
        }
    };

    const handleDeleteCategory = async (id) => {
        if (!window.confirm("Are you sure you want to delete this category?")) return;
        try {
            await deleteCategory(id);
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to delete category");
        }
    };

    const openEditProduct = (p) => {
        setProductForm(p);
        setEditingProductId(p.id);
        setShowProductModal(true);
    };

    const openEditCategory = (c) => {
        setCategoryForm({ name: c.name, description: c.description, parentCategoryId: c.parentCategoryId || "", preferredZoneId: c.preferredZoneId || "" });
        setEditingCategoryId(c.id);
        setShowCategoryModal(true);
    };

    const TABS = [
        { id: "PRODUCTS", label: "Product Catalog", icon: <Package size={16} /> },
        { id: "CATEGORIES", label: "Categories", icon: <FolderTree size={16} /> },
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
                            <input className="input-field" placeholder="Search catalog..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} style={styles.searchInput} />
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
                                    <th style={{...styles.th, textAlign: 'right'}}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? <tr><td colSpan="5" style={styles.emptyState}>Loading products...</td></tr> :
                                 products.map(p => (
                                     <tr key={p.id} style={styles.tr}>
                                        <td style={styles.td}><span style={styles.skuBadge}>{p.sku}</span></td>
                                        <td style={{...styles.td, fontWeight: '500'}}>{p.name}</td>
                                        <td style={{...styles.td, color:'var(--success)', fontWeight:'600'}}>₹{p.sellingPrice}</td>
                                        <td style={styles.td}>{p.categoryName || '-'}</td>
                                        <td style={{...styles.td, textAlign: 'right'}}>
                                            <div style={{display:'flex', gap:'8px', justifyContent:'flex-end'}}>
                                                <button style={styles.iconBtn} title="Barcode Label" onClick={() => handleShowBarcode(p.sku)}><Barcode size={16} color="var(--accent-primary)" /></button>
                                                <button style={styles.iconBtn} onClick={() => openEditProduct(p)}><Edit2 size={16} color="var(--text-secondary)" /></button>
                                                <button style={styles.iconBtn} onClick={() => handleDeleteProduct(p.id)}><Trash2 size={16} color="var(--error)" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {!loading && products.length > 0 && (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)'}}>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
                            <span style={{color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500'}}>Page {page + 1} of {Math.max(1, totalPages)}</span>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT: CATEGORIES */}
            {activeTab === "CATEGORIES" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.tableWrapper}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Name</th>
                                    <th style={styles.th}>Description</th>
                                    <th style={styles.th}>Parent Category ID</th>
                                    <th style={{...styles.th, textAlign: 'right'}}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? <tr><td colSpan="4" style={styles.emptyState}>Loading categories...</td></tr> :
                                 paginatedCategories.map(c => (
                                    <tr key={c.id} style={styles.tr}>
                                        <td style={{...styles.td, fontWeight: '600'}}>{c.name}</td>
                                        <td style={styles.td}>{c.description || '-'}</td>
                                        <td style={styles.td}><span style={styles.skuBadge}>{c.parentCategoryId || 'ROOT'}</span></td>
                                        <td style={{...styles.td, textAlign: 'right'}}>
                                            <div style={{display:'flex', gap:'8px', justifyContent:'flex-end'}}>
                                                <button style={styles.iconBtn} onClick={() => openEditCategory(c)}><Edit2 size={16} color="var(--text-secondary)" /></button>
                                                <button style={styles.iconBtn} onClick={() => handleDeleteCategory(c.id)}><Trash2 size={16} color="var(--error)" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {!loading && paginatedCategories.length > 0 && (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)'}}>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={categoryPage === 0} onClick={() => setCategoryPage(categoryPage - 1)}>Previous</button>
                            <span style={{color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500'}}>Page {categoryPage + 1} of {Math.max(1, totalCategoryPages)}</span>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={categoryPage + 1 >= totalCategoryPages} onClick={() => setCategoryPage(categoryPage + 1)}>Next</button>
                        </div>
                    )}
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
                        {!loading && summary.length > 0 && (
                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)'}}>
                                <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={summaryPage === 0} onClick={() => setSummaryPage(summaryPage - 1)}>Previous</button>
                                <span style={{color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500'}}>Page {summaryPage + 1} of {Math.max(1, totalSummaryPages)}</span>
                                <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={summaryPage + 1 >= totalSummaryPages} onClick={() => setSummaryPage(summaryPage + 1)}>Next</button>
                            </div>
                        )}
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
                    {!loading && logs.length > 0 && (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)'}}>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={logsPage === 0} onClick={() => setLogsPage(logsPage - 1)}>Previous</button>
                            <span style={{color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500'}}>Page {logsPage + 1} of {Math.max(1, totalLogsPages)}</span>
                            <button className="btn-secondary" style={{padding: '6px 12px', fontSize: '13px'}} disabled={logsPage + 1 >= totalLogsPages} onClick={() => setLogsPage(logsPage + 1)}>Next</button>
                        </div>
                    )}
                </div>
            )}

            {/* MODALS */}
            {showCategoryModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={styles.modal}>
                        <DynamicForm
                            config={{
                                title: editingCategoryId ? "Edit Category" : "Create Category", 
                                submitLabel: editingCategoryId ? "Update" : "Create",
                                fields: [
                                    { label: "Category Name", type: "text", value: categoryForm.name, onChange: (v) => setCategoryForm({...categoryForm, name: v}) },
                                    { label: "Description", type: "text", value: categoryForm.description, onChange: (v) => setCategoryForm({...categoryForm, description: v}) },
                                    { 
                                        label: "Parent Category (Optional)", 
                                        type: "custom", 
                                        render: () => (
                                            <select className="input-field" value={categoryForm.parentCategoryId || ""} onChange={(e) => setCategoryForm({...categoryForm, parentCategoryId: e.target.value})}>
                                                <option value="">None (Root Category)</option>
                                                {categories.map(c => (
                                                    <option key={c.id} value={c.id}>{c.name}</option>
                                                ))}
                                            </select>
                                        )
                                    },
                                    { 
                                        label: "Preferred Zone (Optional)", 
                                        type: "custom", 
                                        render: () => (
                                            <select className="input-field" value={categoryForm.preferredZoneId || ""} onChange={(e) => setCategoryForm({...categoryForm, preferredZoneId: e.target.value})}>
                                                <option value="">None (No Preferred Zone)</option>
                                                {zones.map(z => (
                                                    <option key={z.id} value={z.id}>{z.name} ({z.zoneType})</option>
                                                ))}
                                            </select>
                                        )
                                    }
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
                            
                            {/* Dimensions & Weight */}
                            <div><label style={styles.label}>Weight (KG)</label><input type="number" className="input-field" value={productForm.weight} onChange={e => setProductForm({...productForm, weight: e.target.value})} /></div>
                            <div><label style={styles.label}>Dimensions (L×W×H cm)</label>
                                <div style={{display:'flex', gap:'4px'}}>
                                    <input type="number" className="input-field" placeholder="L" value={productForm.length} onChange={e => setProductForm({...productForm, length: e.target.value})} />
                                    <input type="number" className="input-field" placeholder="W" value={productForm.width} onChange={e => setProductForm({...productForm, width: e.target.value})} />
                                    <input type="number" className="input-field" placeholder="H" value={productForm.height} onChange={e => setProductForm({...productForm, height: e.target.value})} />
                                </div>
                            </div>
                            
                            <div><label style={styles.label}>Description</label><input className="input-field" value={productForm.description} onChange={e => setProductForm({...productForm, description: e.target.value})} /></div>
                            
                            {/* Thresholds */}
                            <div><label style={styles.label}>Global Min Threshold</label><input type="number" className="input-field" value={productForm.minThreshold} onChange={e => setProductForm({...productForm, minThreshold: e.target.value})} /></div>
                            <div><label style={styles.label}>Global Max Threshold</label><input type="number" className="input-field" value={productForm.maxThreshold} onChange={e => setProductForm({...productForm, maxThreshold: e.target.value})} /></div>
                            <div><label style={styles.label}>Pick-Face Min (Replenish)</label><input type="number" className="input-field" value={productForm.minReplenishThreshold} onChange={e => setProductForm({...productForm, minReplenishThreshold: e.target.value})} /></div>
                            <div><label style={styles.label}>Pick-Face Max Capacity</label><input type="number" className="input-field" value={productForm.maxPickFaceCapacity} onChange={e => setProductForm({...productForm, maxPickFaceCapacity: e.target.value})} /></div>
                            
                            {/* Tracking Options */}
                            <div style={{display: 'flex', alignItems: 'center', gap: '8px', gridColumn: 'span 2', marginTop: '8px'}}>
                                <input type="checkbox" id="isSerialized" checked={productForm.isSerialized} onChange={e => setProductForm({...productForm, isSerialized: e.target.checked})} />
                                <label htmlFor="isSerialized" style={{...styles.label, marginBottom: 0}}>Serialized Item (Track individual unit IDs)</label>
                                
                                <input type="checkbox" id="isBatchTracked" checked={productForm.isBatchTracked} onChange={e => setProductForm({...productForm, isBatchTracked: e.target.checked})} style={{marginLeft: '20px'}} />
                                <label htmlFor="isBatchTracked" style={{...styles.label, marginBottom: 0}}>Batch Tracked (Track Lot/Expiry)</label>
                            </div>
                        </div>
                        <div style={{display:'flex', gap:'10px', marginTop:'24px', justifyContent:'flex-end'}}>
                                                            <button className="btn-secondary" onClick={() => setShowProductModal(false)}>Cancel</button>
                                                            <button className="btn-primary" onClick={handleCreateProduct}>Create Product</button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

            {/* Barcode Modal */}
            {barcodeSku && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, textAlign: 'center', padding: '32px' }}>
                        <h3 style={{ marginBottom: '16px' }}>Barcode Label</h3>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontFamily: 'monospace' }}>SKU: {barcodeSku}</p>
                        {barcodeLoading ? (
                            <p style={{ color: 'var(--text-secondary)' }}>Generating label...</p>
                        ) : barcodeUrl ? (
                            <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', display: 'inline-block', marginBottom: '24px' }}>
                                <img src={barcodeUrl} alt={barcodeSku} style={{ maxWidth: '100%', height: 'auto', display: 'block' }} />
                            </div>
                        ) : (
                            <p style={{ color: 'var(--error)' }}>Failed to load barcode label</p>
                        )}
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => {
                                if (barcodeUrl) URL.revokeObjectURL(barcodeUrl);
                                setBarcodeSku("");
                                setBarcodeUrl(null);
                            }}>Close</button>
                            {barcodeUrl && (
                                <button className="btn-primary" style={{ flex: 1 }} onClick={() => {
                                    const win = window.open();
                                    win.document.write(`<img src="${barcodeUrl}" style="max-width:100%;" onload="window.print();window.close()"/>`);
                                    win.document.close();
                                }}>Print</button>
                            )}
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
    label: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" },
    
    iconBtn: { background: "none", border: "none", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "4px", transition: "background 0.2s" }
};

export default Inventory;