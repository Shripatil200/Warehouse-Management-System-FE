import { useEffect, useState } from "react";
import { Search, Plus, Edit2, BookOpen, Layers } from "lucide-react";
import { getCategories } from "../../services/inventoryService";
import {
    createProductMaster,
    updateProductMaster,
    searchProductMaster
} from "../../services/productMasterService";
import Card from "../../components/ui/Card";
import DynamicForm from "../../components/DynamicForm";
import Snackbar from "../../components/Snackbar";

export default function ProductMaster() {
    const [definitions, setDefinitions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [showModal, setShowModal] = useState(false);
    const [editingDef, setEditingDef] = useState(null);
    const [form, setForm] = useState({
        name: "",
        description: "",
        barcode: "",
        categoryId: "",
        uom: "PCS",
        weight: 0.1,
        length: 1,
        width: 1,
        height: 1
    });

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const isSupplierOrAdmin = user.role === "SUPPLIER" || user.role === "ADMIN";

    useEffect(() => {
        loadCategories();
    }, []);

    useEffect(() => {
        const delay = setTimeout(() => {
            loadDefinitions();
        }, 300);
        return () => clearTimeout(delay);
    }, [searchQuery, page]);

    const loadCategories = async () => {
        try {
            const res = await getCategories({ size: 100 });
            setCategories(res.data?.content || []);
        } catch (err) {
            console.error("Failed to load categories:", err);
        }
    };

    const loadDefinitions = async () => {
        setLoading(true);
        try {
            const res = await searchProductMaster({
                query: searchQuery || undefined,
                page,
                size: 10
            });
            setDefinitions(res.data?.content || []);
            setTotalPages(res.data?.totalPages || 1);
        } catch (err) {
            console.error("Failed to load product definitions:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        try {
            if (!form.name) return showSnackbar("Name is required", "error");
            if (!form.uom) return showSnackbar("UOM is required", "error");

            const payload = {
                ...form,
                weight: Number(form.weight),
                length: Number(form.length),
                width: Number(form.width),
                height: Number(form.height)
            };

            if (editingDef) {
                await updateProductMaster(editingDef.id, payload);
                showSnackbar("Product definition updated!", "success");
            } else {
                await createProductMaster(payload);
                showSnackbar("Product definition created!", "success");
            }

            setShowModal(false);
            resetForm();
            loadDefinitions();
        } catch (err) {
            showSnackbar(err.response?.data?.message || err.message || "Failed to save definition", "error");
        }
    };

    const resetForm = () => {
        setEditingDef(null);
        setForm({
            name: "",
            description: "",
            barcode: "",
            categoryId: "",
            uom: "PCS",
            weight: 0.1,
            length: 1,
            width: 1,
            height: 1
        });
    };

    const handleEdit = (def) => {
        setEditingDef(def);
        setForm({
            name: def.name || "",
            description: def.description || "",
            barcode: def.barcode || "",
            categoryId: def.categoryId || "",
            uom: def.uom || "PCS",
            weight: def.weight || 0.1,
            length: def.length || 1,
            width: def.width || 1,
            height: def.height || 1
        });
        setShowModal(true);
    };

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const formConfig = {
        title: editingDef ? "Edit Product Definition" : "New Product Definition",
        submitLabel: editingDef ? "Update" : "Create",
        fields: [
            { label: "Product Name", type: "text", value: form.name, onChange: (v) => setForm({ ...form, name: v }) },
            { label: "Description", type: "text", value: form.description, onChange: (v) => setForm({ ...form, description: v }) },
            { label: "Barcode (Optional)", type: "text", value: form.barcode, onChange: (v) => setForm({ ...form, barcode: v }) },
            {
                label: "Category",
                type: "custom",
                render: () => (
                    <select
                        className="input-field"
                        value={form.categoryId}
                        onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                        style={{ width: "100%", padding: "12px", background: "var(--bg-primary)" }}
                    >
                        <option value="">Select Category</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                )
            },
            {
                label: "Unit of Measure (UOM)",
                type: "custom",
                render: () => (
                    <select
                        className="input-field"
                        value={form.uom}
                        onChange={(e) => setForm({ ...form, uom: e.target.value })}
                        style={{ width: "100%", padding: "12px", background: "var(--bg-primary)" }}
                    >
                        <option value="PCS">PCS (Pieces)</option>
                        <option value="BOX">BOX</option>
                        <option value="KG">KG</option>
                    </select>
                )
            },
            { label: "Weight (kg)", type: "number", value: form.weight, min: 0, step: 0.001, onChange: (v) => setForm({ ...form, weight: v }) },
            {
                label: "Dimensions (L × W × H cm)",
                type: "custom",
                render: () => (
                    <div style={{ display: "flex", gap: "8px" }}>
                        <input
                            type="number"
                            placeholder="L"
                            className="input-field"
                            value={form.length}
                            onChange={(e) => setForm({ ...form, length: e.target.value })}
                            min="0"
                        />
                        <input
                            type="number"
                            placeholder="W"
                            className="input-field"
                            value={form.width}
                            onChange={(e) => setForm({ ...form, width: e.target.value })}
                            min="0"
                        />
                        <input
                            type="number"
                            placeholder="H"
                            className="input-field"
                            value={form.height}
                            onChange={(e) => setForm({ ...form, height: e.target.value })}
                            min="0"
                        />
                    </div>
                )
            }
        ]
    };

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Global Product Master</h1>
                    <p style={styles.subtitle}>Define catalog entries, universal specifications, and dimensional standards.</p>
                </div>
                {isSupplierOrAdmin && (
                    <button className="btn-primary" style={styles.addBtn} onClick={() => { resetForm(); setShowModal(true); }}>
                        <Plus size={18} /> New Definition
                    </button>
                )}
            </div>

            <div className="glass-panel" style={styles.mainCard}>
                {/* Search / Toolbar */}
                <div style={styles.toolbar}>
                    <div style={styles.searchWrapper}>
                        <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                        <input
                            className="input-field"
                            placeholder="Search universal catalog by name or barcode..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setPage(0);
                            }}
                            style={styles.searchInput}
                        />
                    </div>
                </div>

                {/* Table */}
                <div style={styles.tableWrapper}>
                    {loading ? (
                        <div style={styles.emptyState}>Loading master catalog entries...</div>
                    ) : definitions.length === 0 ? (
                        <div style={styles.emptyState}>No product definitions found.</div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Barcode</th>
                                    <th style={styles.th}>Name</th>
                                    <th style={styles.th}>Category</th>
                                    <th style={styles.th}>UOM</th>
                                    <th style={styles.th}>Specs (Weight / Size)</th>
                                    {isSupplierOrAdmin && <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {definitions.map((def) => (
                                    <tr key={def.id} style={styles.tr}>
                                        <td style={styles.td}>
                                            <span style={styles.barcodeBadge}>{def.barcode || "NO BARCODE"}</span>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: "flex", flexDirection: "column" }}>
                                                <span style={{ fontWeight: "600" }}>{def.name}</span>
                                                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{def.description || "No description provided"}</span>
                                            </div>
                                        </td>
                                        <td style={styles.td}>
                                            <span style={{
                                                fontSize: "12px",
                                                background: "rgba(59, 130, 246, 0.15)",
                                                color: "var(--accent-primary)",
                                                padding: "4px 8px",
                                                borderRadius: "6px",
                                                fontWeight: "500",
                                                border: "1px solid rgba(59, 130, 246, 0.2)"
                                            }}>
                                                {def.categoryName || "Uncategorized"}
                                            </span>
                                        </td>
                                        <td style={styles.td}>{def.uom}</td>
                                        <td style={styles.td}>
                                            <span style={{ fontSize: "13px" }}>
                                                {def.weight} kg • {def.length}x{def.width}x{def.height} cm
                                            </span>
                                        </td>
                                        {isSupplierOrAdmin && (
                                            <td style={{ ...styles.td, textAlign: "right" }}>
                                                <button style={styles.iconBtn} onClick={() => handleEdit(def)}>
                                                    <Edit2 size={16} color="var(--text-secondary)" />
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pagination */}
                {!loading && definitions.length > 0 && (
                    <div style={styles.pagination}>
                        <button className="btn-secondary" style={styles.pageBtn} disabled={page === 0} onClick={() => setPage(page - 1)}>
                            Previous
                        </button>
                        <span style={styles.pageInfo}>
                            Page {page + 1} of {Math.max(1, totalPages)}
                        </span>
                        <button className="btn-secondary" style={styles.pageBtn} disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
                            Next
                        </button>
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "500px" }}>
                        <DynamicForm
                            config={formConfig}
                            onSubmit={handleSubmit}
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
    toolbar: { display: "flex", gap: "16px", flexWrap: "wrap", padding: "20px" },
    searchWrapper: { position: "relative", flex: "1 1 300px" },
    searchIcon: { position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" },
    searchInput: { paddingLeft: "38px", width: "100%" },

    tableWrapper: { overflowX: "auto", padding: "0 20px 20px 20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },

    barcodeBadge: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px", border: "1px solid var(--glass-border)" },
    iconBtn: { background: "none", border: "none", cursor: "pointer", padding: "6px", borderRadius: "4px", transition: "background 0.2s" },

    pagination: { display: "flex", justifyContent: "center", alignItems: "center", gap: "16px", padding: "16px", borderTop: "1px solid var(--glass-border)" },
    pageBtn: { padding: "8px 16px", fontSize: "13px" },
    pageInfo: { fontSize: "14px", color: "var(--text-secondary)" },

    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" }
};
