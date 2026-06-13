import React, { useEffect, useState } from "react";
import { Truck, Search, Filter, ClipboardList, Plus, Trash2, Edit2, Eye } from "lucide-react";
import { getPurchaseOrders, createPurchaseOrder, markPoAsArrived } from "../../services/purchaseOrderService";
import { getAllSuppliers, createSupplier, updateSupplier, deactivateSupplier } from "../../services/supplierService";
import { getCategories, getProducts } from "../../services/inventoryService";

const Purchase = () => {
    const [activeTab, setActiveTab] = useState("ORDERS");
    
    // Purchase Orders State
    const [purchaseOrders, setPurchaseOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [poForm, setPoForm] = useState({
        supplierId: "",
        items: [{ sku: "", quantity: 1, unitCost: 0 }]
    });
    const [poCategoryFilter, setPoCategoryFilter] = useState("");
    const [selectedPo, setSelectedPo] = useState(null);
    const [poPage, setPoPage] = useState(0);
    const [totalPoPages, setTotalPoPages] = useState(1);

    // Suppliers State
    const [suppliers, setSuppliers] = useState([]);
    const [registrySuppliers, setRegistrySuppliers] = useState([]);
    const [supplierSearch, setSupplierSearch] = useState("");
    const [showSupplierModal, setShowSupplierModal] = useState(false);
    const [editingSupplierId, setEditingSupplierId] = useState(null);
    const [supplierForm, setSupplierForm] = useState({
        name: "",
        email: "",
        contactNumber: "",
        companyName: "",
        gstNumber: "",
        address: "",
        website: "",
        categoryIds: []
    });
    const [supplierPage, setSupplierPage] = useState(0);
    const [totalSupplierPages, setTotalSupplierPages] = useState(1);

    // Categories
    const [categories, setCategories] = useState([]);

    // Products catalog
    const [products, setProducts] = useState([]);

    const warehouseId = JSON.parse(localStorage.getItem("user") || "{}").warehouseId;

    useEffect(() => {
        setPoPage(0);
        setSupplierPage(0);
    }, [activeTab]);

    useEffect(() => {
        loadData();
    }, [activeTab, statusFilter, poPage, supplierPage, search, supplierSearch]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [catRes, prodRes] = await Promise.all([
                getCategories({ size: 1000 }),
                getProducts({ size: 1000 })
            ]);
            setCategories(catRes.data?.content || []);
            setProducts(prodRes.data?.content || []);

            if (activeTab === "ORDERS") {
                const [poRes, supRes] = await Promise.all([
                    getPurchaseOrders({
                        status: statusFilter || undefined,
                        page: poPage,
                        size: 10,
                        search: search || undefined
                    }),
                    getAllSuppliers({ size: 1000 })
                ]);
                setPurchaseOrders(poRes.data?.content || poRes.data || []);
                setTotalPoPages(poRes.data?.page?.totalPages !== undefined ? poRes.data.page.totalPages : (poRes.data?.totalPages || 1));
                setSuppliers(supRes.data?.content || []);
            } else if (activeTab === "SUPPLIERS") {
                const supRes = await getAllSuppliers({
                    page: supplierPage,
                    size: 10,
                    query: supplierSearch || undefined,
                    search: supplierSearch || undefined
                });
                setRegistrySuppliers(supRes.data?.content || []);
                setTotalSupplierPages(supRes.data?.page?.totalPages !== undefined ? supRes.data.page.totalPages : (supRes.data?.totalPages || 1));
                
                // We should also load all suppliers for any dropdowns if needed, or just let suppliers be
                const allSupRes = await getAllSuppliers({ size: 1000 });
                setSuppliers(allSupRes.data?.content || []);
            }
        } catch (err) {
            console.error("Failed to load purchase data", err);
        } finally {
            setLoading(false);
        }
    };

    // PO handlers
    const handleCreatePO = async () => {
        try {
            if (!poForm.supplierId) return alert("Supplier is required");
            if (poForm.items.some(i => !i.sku || i.quantity < 1 || i.unitCost <= 0)) {
                return alert("Invalid items data. Ensure SKU, Qty, and Cost are set.");
            }

            await createPurchaseOrder({
                supplierId: poForm.supplierId,
                warehouseId,
                items: poForm.items
            });
            setShowModal(false);
            setPoForm({ supplierId: "", items: [{ sku: "", quantity: 1, unitCost: 0 }] });
            setPoCategoryFilter("");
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

    const updateProductSelection = (idx, sku) => {
        const newItems = [...poForm.items];
        newItems[idx].sku = sku;
        const matchedProduct = products.find(p => p.sku === sku);
        if (matchedProduct) {
            newItems[idx].unitCost = matchedProduct.costPrice || 0;
        }
        setPoForm({ ...poForm, items: newItems });
    };

    const handleMarkArrived = async (id) => {
        if (!window.confirm("Are you sure this shipment has arrived at the receiving dock?")) return;
        try {
            await markPoAsArrived(id);
            setSelectedPo(null);
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to mark purchase order as arrived");
        }
    };

    // Supplier handlers
    const handleCreateSupplier = async () => {
        try {
            if (!supplierForm.name || !supplierForm.email || !supplierForm.contactNumber || !supplierForm.companyName) {
                return alert("Required fields: Contact Person (Name), Email, Phone, Company Name");
            }
            if (!/^[0-9]{10}$/.test(supplierForm.contactNumber)) {
                return alert("Contact number must be exactly 10 digits");
            }

            if (editingSupplierId) {
                await updateSupplier(editingSupplierId, supplierForm);
                setEditingSupplierId(null);
            } else {
                await createSupplier(supplierForm);
            }
            setShowSupplierModal(false);
            setSupplierForm({ name: "", email: "", contactNumber: "", companyName: "", gstNumber: "", address: "", website: "", categoryIds: [] });
            loadData();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to save supplier");
        }
    };

    const handleDeactivateSupplier = async (id) => {
        if (!window.confirm("Are you sure you want to deactivate this supplier?")) return;
        try {
            await deactivateSupplier(id);
            loadData();
        } catch (err) {
            alert("Failed to deactivate supplier");
        }
    };

    const openEditSupplier = (sup) => {
        setSupplierForm({
            name: sup.name,
            email: sup.email,
            contactNumber: sup.contactNumber,
            companyName: sup.companyName,
            gstNumber: sup.gstNumber || "",
            address: sup.address || "",
            website: sup.website || "",
            categoryIds: sup.categoryIds || []
        });
        setEditingSupplierId(sup.id);
        setShowSupplierModal(true);
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "PENDING": return { background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" };
            case "SHIPPED": return { background: "rgba(139, 92, 246, 0.1)", color: "#8b5cf6" };
            case "PARTIALLY_RECEIVED": return { background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" };
            case "RECEIVED": return { background: "rgba(16, 185, 129, 0.1)", color: "#10b981" };
            case "CANCELLED": return { background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" };
            default: return { background: "rgba(255, 255, 255, 0.05)", color: "var(--text-secondary)" };
        }
    };

    const filteredPOs = purchaseOrders.filter((po) =>
        po.id.toLowerCase().includes(search.toLowerCase()) ||
        (po.supplierName && po.supplierName.toLowerCase().includes(search.toLowerCase()))
    );

    const filteredSuppliers = registrySuppliers.filter((s) =>
        s.companyName.toLowerCase().includes(supplierSearch.toLowerCase()) ||
        s.name.toLowerCase().includes(supplierSearch.toLowerCase()) ||
        s.id.toLowerCase().includes(supplierSearch.toLowerCase())
    );

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Purchasing & Suppliers</h1>
                    <p style={styles.subtitle}>Manage inbound stock, purchase orders, and supplier relationships.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    {activeTab === "SUPPLIERS" && (
                        <button className="btn-primary" style={styles.addBtn} onClick={() => {
                            setSupplierForm({ name: "", email: "", contactNumber: "", companyName: "", gstNumber: "", address: "", website: "", categoryIds: [] });
                            setEditingSupplierId(null);
                            setShowSupplierModal(true);
                        }}>
                            <Plus size={18} /> New Supplier
                        </button>
                    )}
                    {activeTab === "ORDERS" && (
                        <button className="btn-primary" style={styles.addBtn} onClick={() => {
                            setPoCategoryFilter("");
                            setShowModal(true);
                        }}>
                            <Plus size={18} /> Create PO
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div style={styles.tabs}>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "ORDERS" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "ORDERS" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "ORDERS" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => { setActiveTab("ORDERS"); setSearch(""); }}
                >
                    <ClipboardList size={16} /> Purchase Orders
                </button>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "SUPPLIERS" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "SUPPLIERS" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "SUPPLIERS" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => { setActiveTab("SUPPLIERS"); setSupplierSearch(""); }}
                >
                    <Truck size={16} /> Supplier Registry
                </button>
            </div>

            {/* TAB CONTENT: ORDERS */}
            {activeTab === "ORDERS" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.toolbar}>
                        <div style={styles.searchWrapper}>
                            <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                            <input
                                className="input-field"
                                placeholder="Search by PO ID or Supplier..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPoPage(0); }}
                                style={styles.searchInput}
                            />
                        </div>

                        <div style={styles.filterWrapper}>
                            <Filter size={18} color="var(--text-secondary)" style={styles.filterIcon} />
                            <select
                                className="input-field"
                                value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setPoPage(0); }}
                                style={styles.filterSelect}
                            >
                                <option value="">All Statuses</option>
                                <option value="PENDING">PENDING</option>
                                <option value="SHIPPED">SHIPPED</option>
                                <option value="PARTIALLY_RECEIVED">PARTIALLY RECEIVED</option>
                                <option value="RECEIVED">RECEIVED</option>
                                <option value="CANCELLED">CANCELLED</option>
                            </select>
                        </div>
                    </div>

                    <div style={styles.tableWrapper}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading purchase orders...</div>
                        ) : (
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>PO ID</th>
                                        <th style={styles.th}>Date</th>
                                        <th style={styles.th}>Supplier</th>
                                        <th style={styles.th}>Expected Items</th>
                                        <th style={styles.th}>Status</th>
                                        <th style={{ ...styles.th, textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredPOs.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" style={styles.emptyState}>No inbound purchase orders found.</td>
                                        </tr>
                                    ) : (
                                        filteredPOs.map((po) => {
                                            return (
                                                <tr key={po.id} style={styles.tr}>
                                                    <td style={styles.td}>
                                                        <span style={styles.idBadge}>{po.id.substring(0, 8).toUpperCase()}...</span>
                                                    </td>
                                                    <td style={styles.td}>
                                                        {new Date(po.createdAt || Date.now()).toLocaleDateString()}
                                                    </td>
                                                    <td style={styles.td}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '500' }}>
                                                            <Truck size={14} color="var(--text-secondary)" />
                                                            <span>{po.supplierName || "Unknown Supplier"}</span>
                                                        </div>
                                                    </td>
                                                    <td style={styles.td}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <ClipboardList size={14} color="var(--text-secondary)" />
                                                            <span>{po.items?.length || 0} unique SKUs</span>
                                                        </div>
                                                    </td>
                                                    <td style={styles.td}>
                                                        <span style={{ ...styles.statusBadge, ...getStatusStyle(po.status) }}>
                                                            {po.status}
                                                        </span>
                                                    </td>
                                                    <td style={{ ...styles.td, textAlign: 'right' }}>
                                                        <button 
                                                            style={styles.iconBtn} 
                                                            title="View details" 
                                                            onClick={() => setSelectedPo(po)}
                                                        >
                                                            <Eye size={16} color="var(--accent-primary)" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                    {!loading && filteredPOs.length > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)' }}>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={poPage === 0} onClick={() => setPoPage(poPage - 1)}>Previous</button>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Page {poPage + 1} of {Math.max(1, totalPoPages)}</span>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={poPage + 1 >= totalPoPages} onClick={() => setPoPage(poPage + 1)}>Next</button>
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT: SUPPLIERS */}
            {activeTab === "SUPPLIERS" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.toolbar}>
                        <div style={styles.searchWrapper}>
                            <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                            <input
                                className="input-field"
                                placeholder="Search suppliers by name, company, or ID..."
                                value={supplierSearch}
                                onChange={(e) => { setSupplierSearch(e.target.value); setSupplierPage(0); }}
                                style={styles.searchInput}
                            />
                        </div>
                    </div>

                    <div style={styles.tableWrapper}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading suppliers...</div>
                        ) : (
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>ID</th>
                                        <th style={styles.th}>Company Name</th>
                                        <th style={styles.th}>Contact Person</th>
                                        <th style={styles.th}>Contact Details</th>
                                        <th style={styles.th}>GST Number</th>
                                        <th style={styles.th}>Product Categories</th>
                                        <th style={styles.th}>Status</th>
                                        <th style={{ ...styles.th, textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredSuppliers.length === 0 ? (
                                        <tr>
                                            <td colSpan="8" style={styles.emptyState}>No supplier records found.</td>
                                        </tr>
                                    ) : (
                                        filteredSuppliers.map((sup) => (
                                            <tr key={sup.id} style={styles.tr}>
                                                <td style={styles.td}>
                                                    <span style={styles.idBadge} title={sup.id}>{sup.id.substring(0, 8).toUpperCase()}...</span>
                                                </td>
                                                <td style={{ ...styles.td, fontWeight: '600' }}>
                                                    {sup.companyName}
                                                </td>
                                                <td style={styles.td}>
                                                    {sup.name}
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        <span style={{ fontWeight: '500' }}>{sup.contactNumber}</span>
                                                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{sup.email}</span>
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    {sup.gstNumber || '-'}
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                        {sup.categoryNames && sup.categoryNames.length > 0 ? (
                                                            sup.categoryNames.map(name => (
                                                                <span key={name} style={styles.catBadge}>{name}</span>
                                                            ))
                                                        ) : (
                                                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>None</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    <span style={{ 
                                                        ...styles.statusBadge, 
                                                        background: sup.status === "ACTIVE" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)", 
                                                        color: sup.status === "ACTIVE" ? "#10b981" : "#ef4444" 
                                                    }}>
                                                        {sup.status}
                                                    </span>
                                                </td>
                                                <td style={{ ...styles.td, textAlign: 'right' }}>
                                                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                        <button style={styles.iconBtn} onClick={() => openEditSupplier(sup)}><Edit2 size={16} color="var(--text-secondary)" /></button>
                                                        {sup.status !== "DEACTIVATED" && sup.status !== "INACTIVE" && (
                                                            <button style={styles.iconBtn} onClick={() => handleDeactivateSupplier(sup.id)}><Trash2 size={16} color="var(--error)" /></button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                    {!loading && filteredSuppliers.length > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)' }}>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={supplierPage === 0} onClick={() => setSupplierPage(supplierPage - 1)}>Previous</button>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Page {supplierPage + 1} of {Math.max(1, totalSupplierPages)}</span>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={supplierPage + 1 >= totalSupplierPages} onClick={() => setSupplierPage(supplierPage + 1)}>Next</button>
                        </div>
                    )}
                </div>
            )}

            {/* CREATE/EDIT PO MODAL */}
            {showModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h3 style={{ marginBottom: '20px' }}>Create Purchase Order</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={styles.label}>Filter Suppliers by Product Category</label>
                                <select 
                                    className="input-field" 
                                    style={{ appearance: 'none', marginBottom: '10px' }}
                                    value={poCategoryFilter} 
                                    onChange={e => setPoCategoryFilter(e.target.value)}
                                >
                                    <option value="">All Categories</option>
                                    {categories.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label style={styles.label}>Supplier</label>
                                <select 
                                    className="input-field" 
                                    style={{ appearance: 'none' }}
                                    value={poForm.supplierId} 
                                    onChange={e => setPoForm({ ...poForm, supplierId: e.target.value })}
                                >
                                    <option value="">Select Supplier</option>
                                    {suppliers
                                        .filter(s => s.status === "ACTIVE")
                                        .filter(s => !poCategoryFilter || s.categoryIds.includes(poCategoryFilter))
                                        .map(s => (
                                            <option key={s.id} value={s.id}>
                                                {s.companyName} ({s.id.substring(0, 8).toUpperCase()}...)
                                            </option>
                                        ))
                                    }
                                </select>
                                {suppliers.filter(s => s.status === "ACTIVE").length === 0 ? (
                                    <p style={{ fontSize: '12px', color: '#ef4444', marginTop: '6px' }}>
                                        No active suppliers found. Please add a supplier in the "Supplier Registry" tab first.
                                    </p>
                                ) : poCategoryFilter && suppliers.filter(s => s.status === "ACTIVE" && s.categoryIds.includes(poCategoryFilter)).length === 0 ? (
                                    <p style={{ fontSize: '12px', color: '#ef4444', marginTop: '6px' }}>
                                        No active suppliers provide this category. Clear or change the filter to see other suppliers.
                                    </p>
                                ) : null}
                            </div>

                            <div>
                                <label style={styles.label}>Expected Line Items</label>
                                {poForm.items.map((item, idx) => (
                                    <div key={idx} style={{ marginBottom: '12px', padding: '12px', background: 'rgba(255,255,255,0.01)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                            <select 
                                                className="input-field" 
                                                style={{ flex: 2.5, appearance: 'none' }}
                                                value={item.sku} 
                                                onChange={e => updateProductSelection(idx, e.target.value)}
                                            >
                                                <option value="">Select Product (SKU)</option>
                                                {products
                                                    .filter(p => !poCategoryFilter || p.categoryId === poCategoryFilter)
                                                    .map(p => (
                                                        <option key={p.sku} value={p.sku}>
                                                            {p.name} ({p.sku})
                                                        </option>
                                                    ))
                                                }
                                            </select>
                                            <input 
                                                type="number" 
                                                className="input-field" 
                                                placeholder="Qty" 
                                                min="1" 
                                                style={{ flex: 1 }} 
                                                value={item.quantity} 
                                                onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 0)} 
                                            />
                                            <input 
                                                type="number" 
                                                className="input-field" 
                                                placeholder="Unit Cost (₹)" 
                                                min="0.01" 
                                                step="0.01" 
                                                style={{ flex: 1.5 }} 
                                                value={item.unitCost} 
                                                onChange={e => updateItem(idx, 'unitCost', parseFloat(e.target.value) || 0)} 
                                            />
                                            <button className="btn-secondary" style={{ padding: '10px' }} onClick={() => removeItem(idx)}><Trash2 size={16} color="#ef4444" /></button>
                                        </div>
                                        {item.sku && (
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                <span>Line Total: <strong style={{ color: 'var(--success)' }}>₹{(item.unitCost * item.quantity || 0).toLocaleString()}</strong></span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                <button className="btn-secondary" style={{ width: '100%', padding: '10px' }} onClick={addItem}>
                                    <Plus size={16} /> Add Another SKU
                                </button>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--glass-border)' }}>
                            <div>
                                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total PO Value</span>
                                <h4 style={{ margin: '4px 0 0 0', color: 'var(--accent-primary)', fontSize: '18px', fontWeight: '700' }}>
                                    ₹{poForm.items.reduce((sum, item) => sum + (item.unitCost * item.quantity || 0), 0).toLocaleString()}
                                </h4>
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button className="btn-primary" disabled={suppliers.filter(s => s.status === "ACTIVE").length === 0} onClick={handleCreatePO}>Submit PO</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* CREATE/EDIT SUPPLIER MODAL */}
            {showSupplierModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h3 style={{ marginBottom: '20px' }}>{editingSupplierId ? "Edit Supplier Details" : "Add New Supplier"}</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div style={{ gridColumn: 'span 2' }}>
                                <label style={styles.label}>Company Name *</label>
                                <input className="input-field" value={supplierForm.companyName} onChange={e => setSupplierForm({ ...supplierForm, companyName: e.target.value })} />
                            </div>
                            <div>
                                <label style={styles.label}>Contact Person Name *</label>
                                <input className="input-field" value={supplierForm.name} onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })} />
                            </div>
                            <div>
                                <label style={styles.label}>Contact Phone (10 digits) *</label>
                                <input className="input-field" placeholder="e.g. 9876543210" value={supplierForm.contactNumber} onChange={e => setSupplierForm({ ...supplierForm, contactNumber: e.target.value })} />
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                                <label style={styles.label}>Email Address *</label>
                                <input type="email" className="input-field" placeholder="e.g. contact@company.com" value={supplierForm.email} onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} />
                            </div>
                            <div>
                                <label style={styles.label}>GST Number</label>
                                <input className="input-field" placeholder="e.g. 27AAPFU0939F1ZV" value={supplierForm.gstNumber} onChange={e => setSupplierForm({ ...supplierForm, gstNumber: e.target.value })} />
                            </div>
                            <div>
                                <label style={styles.label}>Website</label>
                                <input className="input-field" placeholder="e.g. https://company.com" value={supplierForm.website} onChange={e => setSupplierForm({ ...supplierForm, website: e.target.value })} />
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                                <label style={styles.label}>Provides Categories</label>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
                                    {categories.map(c => (
                                        <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                                            <input 
                                                type="checkbox" 
                                                checked={supplierForm.categoryIds.includes(c.id)} 
                                                onChange={e => {
                                                    const ids = e.target.checked 
                                                        ? [...supplierForm.categoryIds, c.id]
                                                        : supplierForm.categoryIds.filter(id => id !== c.id);
                                                    setSupplierForm({ ...supplierForm, categoryIds: ids });
                                                }}
                                            />
                                            {c.name}
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                                <label style={styles.label}>Address</label>
                                <textarea 
                                    className="input-field" 
                                    style={{ height: '80px', padding: '10px', resize: 'vertical' }} 
                                    placeholder="Company office or warehouse address..."
                                    value={supplierForm.address} 
                                    onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })}
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '24px', justifyContent: 'flex-end' }}>
                            <button className="btn-secondary" onClick={() => setShowSupplierModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleCreateSupplier}>{editingSupplierId ? "Update Details" : "Create Supplier"}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW PO DETAILS MODAL */}
            {selectedPo && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '12px' }}>
                            <h3 style={{ margin: 0 }}>Purchase Order Details</h3>
                            <span style={{ ...styles.statusBadge, ...getStatusStyle(selectedPo.status) }}>{selectedPo.status}</span>
                        </div>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                            <div>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>PO ID</span>
                                <p style={{ fontWeight: '600', fontFamily: 'monospace', margin: '4px 0 0 0', wordBreak: 'break-all' }}>{selectedPo.id}</p>
                            </div>
                            <div>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Supplier</span>
                                <p style={{ fontWeight: '600', margin: '4px 0 0 0' }}>{selectedPo.supplierName}</p>
                            </div>
                            <div>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Order Date</span>
                                <p style={{ fontWeight: '600', margin: '4px 0 0 0' }}>{new Date(selectedPo.orderDate || selectedPo.createdAt || Date.now()).toLocaleString()}</p>
                            </div>
                            <div>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Expected Delivery</span>
                                <p style={{ fontWeight: '600', margin: '4px 0 0 0' }}>{new Date(selectedPo.expectedDate || Date.now()).toLocaleDateString()}</p>
                            </div>
                        </div>

                        <h4 style={{ marginBottom: '12px' }}>Expected Line Items</h4>
                        <div style={{ overflowX: 'auto', border: '1px solid var(--glass-border)', borderRadius: '8px', marginBottom: '24px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--glass-border)' }}>
                                        <th style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-secondary)' }}>SKU</th>
                                        <th style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-secondary)' }}>Product Name</th>
                                        <th style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'right' }}>Expected Qty</th>
                                        <th style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'right' }}>Unit Cost</th>
                                        <th style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'right' }}>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedPo.items && selectedPo.items.map((item, idx) => (
                                        <tr key={idx} style={{ borderBottom: idx < selectedPo.items.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}>
                                            <td style={{ padding: '12px 14px' }}><span style={styles.idBadge}>{item.sku}</span></td>
                                            <td style={{ padding: '12px 14px', fontWeight: '500' }}>{item.productName}</td>
                                            <td style={{ padding: '12px 14px', textAlign: 'right' }}>{item.quantity}</td>
                                            <td style={{ padding: '12px 14px', textAlign: 'right', color: 'var(--success)' }}>₹{item.unitCost?.toLocaleString()}</td>
                                            <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: '600' }}>₹{item.lineTotal?.toLocaleString() || (item.unitCost * item.quantity).toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total Order Value</span>
                                <h3 style={{ margin: '4px 0 0 0', color: 'var(--accent-primary)', fontSize: '20px', fontWeight: '700' }}>₹{selectedPo.totalOrderValue?.toLocaleString()}</h3>
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                {selectedPo.status === "PENDING" && (
                                    <button 
                                        className="btn-primary" 
                                        onClick={() => handleMarkArrived(selectedPo.id)}
                                        style={{ background: '#10b981', borderColor: 'transparent' }}
                                    >
                                        Mark Arrived
                                    </button>
                                )}
                                <button className="btn-secondary" onClick={() => setSelectedPo(null)}>Close</button>
                            </div>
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
    catBadge: { background: "rgba(59, 130, 246, 0.1)", color: "#60a5fa", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600" },

    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" },
    label: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" },
    iconBtn: { background: "none", border: "none", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "4px", transition: "background 0.2s" }
};

export default Purchase;