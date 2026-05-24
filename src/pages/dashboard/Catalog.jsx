import { useEffect, useState } from "react";
import { 
    ShoppingBag, Plus, Edit2, Trash2, User, Key, DollarSign, 
    Calendar, ClipboardList, Info, Sparkles 
} from "lucide-react";
import { 
    addCatalogueProduct, 
    updateCatalogueProduct, 
    deactivateCatalogueProduct, 
    getMyCatalogue 
} from "../../services/supplierCatalogueService";
import { 
    getSupplierProfile, 
    updateSupplierProfile 
} from "../../services/supplierService";
import { getSupplierRevenueReportById } from "../../services/reportService";
import { searchProductMaster } from "../../services/productMasterService";
import Card from "../../components/ui/Card";
import DynamicForm from "../../components/DynamicForm";
import Snackbar from "../../components/Snackbar";

export default function Catalog() {
    const [activeTab, setActiveTab] = useState("CATALOG");

    // Catalog states
    const [catalogue, setCatalogue] = useState([]);
    const [catalogLoading, setCatalogLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [form, setForm] = useState({
        productMasterId: "",
        supplyPrice: 10,
        leadTimeDays: 7
    });

    // Product master search state inside Catalog add form
    const [searchQuery, setSearchQuery] = useState("");
    const [foundProducts, setFoundProducts] = useState([]);

    // Profile states
    const [profile, setProfile] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileForm, setProfileForm] = useState({
        name: "",
        contactNumber: "",
        companyName: "",
        gstNumber: "",
        address: "",
        website: ""
    });

    // Revenue Report states
    const [revenue, setRevenue] = useState(null);
    const [revenueLoading, setRevenueLoading] = useState(false);
    const [dateRange, setDateRange] = useState({
        from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        to: new Date().toISOString().split('T')[0]
    });

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const supplierId = user.supplierId;

    useEffect(() => {
        if (activeTab === "CATALOG") loadCatalog();
        if (activeTab === "PROFILE") loadProfile();
        if (activeTab === "REVENUE") loadRevenue();
    }, [activeTab, dateRange]);

    // Loaders
    const loadCatalog = async () => {
        setCatalogLoading(true);
        try {
            const res = await getMyCatalogue();
            setCatalogue(res.data || []);
        } catch (err) {
            console.error("Failed to load catalog offerings:", err);
        } finally {
            setCatalogLoading(false);
        }
    };

    const loadProfile = async () => {
        setProfileLoading(true);
        try {
            const res = await getSupplierProfile();
            setProfile(res.data || null);
            if (res.data) {
                setProfileForm({
                    name: res.data.name || "",
                    contactNumber: res.data.contactNumber || "",
                    companyName: res.data.companyName || "",
                    gstNumber: res.data.gstNumber || "",
                    address: res.data.address || "",
                    website: res.data.website || ""
                });
            }
        } catch (err) {
            console.error("Failed to load profile:", err);
        } finally {
            setProfileLoading(false);
        }
    };

    const loadRevenue = async () => {
        if (!supplierId) return;
        setRevenueLoading(true);
        try {
            const res = await getSupplierRevenueReportById(supplierId, dateRange.from, dateRange.to);
            setRevenue(res.data || null);
        } catch (err) {
            console.error(err);
        } finally {
            setRevenueLoading(false);
        }
    };

    // Product search helper inside add catalog form
    useEffect(() => {
        if (searchQuery.length < 2) {
            setFoundProducts([]);
            return;
        }
        const delay = setTimeout(async () => {
            try {
                const res = await searchProductMaster({ query: searchQuery, size: 5 });
                setFoundProducts(res.data?.content || []);
            } catch (err) {
                console.error(err);
            }
        }, 300);
        return () => clearTimeout(delay);
    }, [searchQuery]);

    // Handlers
    const handleSaveCatalogItem = async () => {
        try {
            if (!form.productMasterId) return showSnackbar("Product Master definition is required", "error");
            if (form.supplyPrice <= 0) return showSnackbar("Supply price must be positive", "error");

            const payload = {
                productMasterId: form.productMasterId,
                supplyPrice: Number(form.supplyPrice),
                leadTimeDays: Number(form.leadTimeDays)
            };

            if (editingProduct) {
                await updateCatalogueProduct(editingProduct.id, payload);
                showSnackbar("Catalogue offering updated!", "success");
            } else {
                await addCatalogueProduct(payload);
                showSnackbar("Catalogue offering added!", "success");
            }

            setShowModal(false);
            resetForm();
            loadCatalog();
        } catch (err) {
            showSnackbar(err.response?.data?.message || err.message || "Failed to save catalogue listing", "error");
        }
    };

    const handleDeleteCatalogItem = async (id) => {
        if (!window.confirm("Are you sure you want to deactivate this listing?")) return;
        try {
            await deactivateCatalogueProduct(id);
            showSnackbar("Catalogue offering deactivated", "warning");
            loadCatalog();
        } catch (err) {
            showSnackbar("Failed to deactivate listing", "error");
        }
    };

    const handleUpdateProfile = async () => {
        try {
            if (profileForm.contactNumber.length !== 10) {
                return showSnackbar("Contact number must be exactly 10 digits", "error");
            }
            await updateSupplierProfile(profileForm);
            showSnackbar("Profile updated successfully", "success");
            loadProfile();
        } catch (err) {
            showSnackbar(err.message || "Failed to update profile", "error");
        }
    };

    const resetForm = () => {
        setEditingProduct(null);
        setSearchQuery("");
        setFoundProducts([]);
        setForm({
            productMasterId: "",
            supplyPrice: 10,
            leadTimeDays: 7
        });
    };

    const handleEditCatalogItem = (item) => {
        setEditingProduct(item);
        setForm({
            productMasterId: item.productMasterId || "",
            supplyPrice: item.supplyPrice || 10,
            leadTimeDays: item.leadTimeDays || 7
        });
        setSearchQuery(item.productName || "");
        setShowModal(true);
    };

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Supplier Portal</h1>
                    <p style={styles.subtitle}>Manage your product catalogue, configure wholesale pricing, and view settlements.</p>
                </div>
                {activeTab === "CATALOG" && (
                    <button className="btn-primary" style={styles.addBtn} onClick={() => { resetForm(); setShowModal(true); }}>
                        <Plus size={18} /> Add Product Offering
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={styles.tabs}>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "CATALOG" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "CATALOG" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "CATALOG" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("CATALOG")}
                >
                    Catalogue Offerings
                </button>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "REVENUE" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "REVENUE" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "REVENUE" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("REVENUE")}
                >
                    Revenue Settlements
                </button>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "PROFILE" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "PROFILE" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "PROFILE" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("PROFILE")}
                >
                    Company Profile
                </button>
            </div>

            {/* CATALOG OFFERS TAB */}
            {activeTab === "CATALOG" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.tableWrapper} style={{ padding: "20px" }}>
                        {catalogLoading ? (
                            <div style={styles.emptyState}>Loading offerings catalogue...</div>
                        ) : catalogue.length === 0 ? (
                            <div style={styles.emptyState}>Your catalogue is empty. Click 'Add Product Offering' to start supplying.</div>
                        ) : (
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>SKU / Barcode</th>
                                        <th style={styles.th}>Product Name</th>
                                        <th style={styles.th}>Supply Unit Cost</th>
                                        <th style={styles.th}>Fulfillment Lead Time</th>
                                        <th style={styles.th}>Status</th>
                                        <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {catalogue.map((item) => (
                                        <tr key={item.id} style={styles.tr}>
                                            <td style={styles.td}>
                                                <div style={{ display: "flex", flexDirection: "column" }}>
                                                    <span style={styles.idBadge}>{item.sku}</span>
                                                    <span style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>{item.barcode || "NO BARCODE"}</span>
                                                </div>
                                            </td>
                                            <td style={{ ...styles.td, fontWeight: "600" }}>{item.productName}</td>
                                            <td style={{ ...styles.td, color: "var(--success)", fontWeight: "bold" }}>₹{item.supplyPrice}</td>
                                            <td style={styles.td}>{item.leadTimeDays} Calendar Days</td>
                                            <td style={styles.td}>
                                                <span style={{
                                                    ...styles.statusBadge,
                                                    background: item.active ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                                                    color: item.active ? "#10b981" : "#ef4444"
                                                }}>{item.active ? "ACTIVE" : "INACTIVE"}</span>
                                            </td>
                                            <td style={{ ...styles.td, textAlign: "right" }}>
                                                <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                                    <button style={styles.iconBtn} onClick={() => handleEditCatalogItem(item)}><Edit2 size={16} color="var(--text-secondary)" /></button>
                                                    {item.active && (
                                                        <button style={styles.iconBtn} onClick={() => handleDeleteCatalogItem(item.id)}><Trash2 size={16} color="var(--error)" /></button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            )}

            {/* REVENUE TAB */}
            {activeTab === "REVENUE" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                    <div style={{ display: "flex", gap: "16px", alignItems: "flex-end", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <label style={styles.formLabel}>From Date</label>
                            <input type="date" className="input-field" value={dateRange.from} onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <label style={styles.formLabel}>To Date</label>
                            <input type="date" className="input-field" value={dateRange.to} onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })} />
                        </div>
                    </div>

                    {revenueLoading ? (
                        <div style={styles.emptyState}>Loading revenue summary...</div>
                    ) : !revenue ? (
                        <div style={styles.emptyState}>No revenue data recorded for selected period.</div>
                    ) : (
                        <div style={styles.kpiGrid}>
                            <Card title="Total Spent by Warehouse">
                                <h3 style={{ fontSize: "36px", fontWeight: "800", color: "var(--accent-primary)", marginTop: "10px" }}>
                                    ₹{revenue.totalSpend || 0}
                                </h3>
                                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "8px" }}>Proceeds from purchase orders received.</p>
                            </Card>

                            <Card title="Consignment Commissions">
                                <h3 style={{ fontSize: "36px", fontWeight: "800", color: "var(--error)", marginTop: "10px" }}>
                                    -₹{revenue.commissionEarned || 0}
                                </h3>
                                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "8px" }}>Commission percentage deducted on sales.</p>
                            </Card>

                            <Card title="Storage Rentals Paid">
                                <h3 style={{ fontSize: "36px", fontWeight: "800", color: "var(--error)", marginTop: "10px" }}>
                                    -₹{revenue.binRentalRevenue || 0}
                                </h3>
                                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "8px" }}>Total cost paid for storage bin rentals.</p>
                            </Card>

                            <Card title="Net Balance Yield">
                                <h3 style={{ fontSize: "36px", fontWeight: "800", color: "var(--success)", marginTop: "10px" }}>
                                    ₹{revenue.netPosition || 0}
                                </h3>
                                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "8px" }}>Your absolute earnings after commission and rental deductions.</p>
                            </Card>
                        </div>
                    )}
                </div>
            )}

            {/* PROFILE TAB */}
            {activeTab === "PROFILE" && (
                <div className="glass-panel" style={{ padding: "40px", maxWidth: "600px" }}>
                    <h3 style={{ marginBottom: "24px", display: "flex", alignItems: "center", gap: "10px" }}>
                        <User size={20} color="var(--accent-primary)" /> Profile Management
                    </h3>
                    
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                        <div style={styles.formGroup}>
                            <label style={styles.formLabel}>Contact Person Name</label>
                            <input type="text" className="input-field" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.formLabel}>Registered Company Name</label>
                            <input type="text" className="input-field" value={profileForm.companyName} onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })} />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                            <div style={styles.formGroup}>
                                <label style={styles.formLabel}>Contact Mobile (10-digit)</label>
                                <input type="text" className="input-field" value={profileForm.contactNumber} onChange={(e) => setProfileForm({ ...profileForm, contactNumber: e.target.value.replace(/\D/g, "").slice(0,10) })} />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.formLabel}>GSTIN ID</label>
                                <input type="text" className="input-field" value={profileForm.gstNumber} onChange={(e) => setProfileForm({ ...profileForm, gstNumber: e.target.value })} />
                            </div>
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.formLabel}>Corporate Website</label>
                            <input type="text" className="input-field" value={profileForm.website} onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })} />
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.formLabel}>Physical Address</label>
                            <input type="text" className="input-field" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} />
                        </div>

                        <button className="btn-primary" style={{ marginTop: "10px" }} onClick={handleUpdateProfile}>
                            Save Company Profile
                        </button>
                    </div>
                </div>
            )}

            {/* ADD / EDIT CATALOG MODAL */}
            {showModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "450px" }}>
                        <h3 style={{ marginBottom: "20px" }}>{editingProduct ? "Edit Product Offering" : "Add Product Offering"}</h3>
                        
                        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                            {!editingProduct && (
                                <div style={{ position: "relative" }}>
                                    <label style={styles.formLabel}>Link Product Master Definition</label>
                                    <input 
                                        type="text" 
                                        className="input-field" 
                                        placeholder="Search global product catalog..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    {foundProducts.length > 0 && (
                                        <div style={styles.dropdown}>
                                            {foundProducts.map(p => (
                                                <div 
                                                    key={p.id} 
                                                    style={styles.dropdownItem}
                                                    onClick={() => {
                                                        setForm({ ...form, productMasterId: p.id });
                                                        setFoundProducts([]);
                                                        setSearchQuery(p.name);
                                                    }}
                                                >
                                                    {p.name} ({p.barcode || "No Barcode"})
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div>
                                <label style={styles.formLabel}>Supply Price Unit Cost (₹)</label>
                                <input 
                                    type="number" 
                                    className="input-field" 
                                    value={form.supplyPrice}
                                    onChange={(e) => setForm({ ...form, supplyPrice: Number(e.target.value) })}
                                    min="0.01"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label style={styles.formLabel}>Fulfillment Lead Time (Calendar Days)</label>
                                <input 
                                    type="number" 
                                    className="input-field" 
                                    value={form.leadTimeDays}
                                    onChange={(e) => setForm({ ...form, leadTimeDays: Number(e.target.value) })}
                                    min="0"
                                />
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", marginTop: "24px", justifyContent: "flex-end" }}>
                            <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleSaveCatalogItem}>Save Offering</button>
                        </div>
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

    tabs: { display: "flex", overflowX: "auto", borderBottom: "1px solid var(--glass-border)", gap: "8px" },
    tab: { display: "flex", alignItems: "center", gap: "8px", padding: "14px 24px", border: "none", cursor: "pointer", fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", transition: "all 0.2s", borderRadius: "8px 8px 0 0" },

    mainCard: { padding: "0", display: "flex", flexDirection: "column" },
    tableWrapper: { overflowX: "auto", padding: "0 20px 20px 20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },

    idBadge: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px", border: "1px solid var(--glass-border)", width: "fit-content" },
    statusBadge: { padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", display: "inline-flex" },
    iconBtn: { background: "none", border: "none", cursor: "pointer", padding: "6px", borderRadius: "4px", transition: "background 0.2s" },

    kpiGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" },

    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },
    formGroup: { display: "flex", flexDirection: "column", gap: "6px" },
    formLabel: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" },

    dropdown: {
        position: "absolute",
        top: "100%",
        left: 0,
        width: "100%",
        background: "var(--bg-secondary)",
        border: "1px solid var(--glass-border)",
        borderRadius: "8px",
        zIndex: 10,
        maxHeight: "150px",
        overflowY: "auto",
        boxShadow: "0 10px 25px rgba(0,0,0,0.5)"
    },
    dropdownItem: {
        padding: "10px 14px",
        cursor: "pointer",
        fontSize: "13px",
        transition: "background 0.2s",
        borderBottom: "1px solid rgba(255,255,255,0.02)"
    }
};
