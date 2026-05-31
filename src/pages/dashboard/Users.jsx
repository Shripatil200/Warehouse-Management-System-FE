import { useEffect, useState } from "react";
import { Copy, Plus, Search, Filter, ShieldCheck, Users as UsersIcon, Settings, UserX, Clock, UserCheck } from "lucide-react";

import DynamicForm from "../../components/DynamicForm";
import CustomDropdown from "../../components/CustomDropdown";

import {
    searchUsers,
    createUser,
    updateUserStatus,
    updateUser,
} from "../../services/userService";

export default function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);

    const [filters, setFilters] = useState({
        query: "",
        role: "",
    });

    const [activeTab, setActiveTab] = useState("ACTIVE");
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        contactNumber: "",
        role: "OPERATOR",
    });

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const warehouseId = user?.warehouseId;

    useEffect(() => {
        const delay = setTimeout(() => loadUsers(), 400);
        return () => clearTimeout(delay);
    }, [filters, activeTab, page]);

    const loadUsers = async () => {
        try {
            setLoading(true);
            const res = await searchUsers({
                ...(filters.query && { query: filters.query }),
                ...(filters.role && { role: filters.role }),
                status: activeTab,
                page,
                size: 15,
            });
            setUsers(res?.content || []);
            setTotalPages(res?.page?.totalPages !== undefined ? res.page.totalPages : (res?.totalPages || 0));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        try {
            if (formData.contactNumber.length !== 10) {
                alert("Contact number must be exactly 10 digits");
                return;
            }
            if (!formData.email.includes("@")) {
                alert("Invalid email format");
                return;
            }

            const payload = { ...formData, warehouseId };

            if (editingUser) {
                await updateUser(editingUser.id, payload);
            } else {
                await createUser(payload);
            }

            resetForm();
            loadUsers();
        } catch (err) {
            alert(err.response?.data?.message || "Validation failed");
        }
    };

    const resetForm = () => {
        setShowModal(false);
        setEditingUser(null);
        setFormData({
            name: "",
            email: "",
            contactNumber: "",
            role: "OPERATOR",
            specialty: "",
        });
    };

    const handleEdit = (u) => {
        setFormData({
            name: u.name || "",
            email: u.email || "",
            contactNumber: u.contactNumber || "",
            role: u.role || "OPERATOR",
            specialty: u.specialty || "",
        });
        setEditingUser(u);
        setShowModal(true);
    };

    const handleStatusChange = async (id, status) => {
        await updateUserStatus(id, status);
        loadUsers();
    };

    const copyId = (id) => navigator.clipboard.writeText(id);

    const fields = [
        { label: "Name", type: "text", value: formData.name, onChange: (v) => setFormData({ ...formData, name: v }) },
        { label: "Email", type: "email", value: formData.email, onChange: (v) => setFormData({ ...formData, email: v }) },
        {
            label: "Contact Number", type: "text", value: formData.contactNumber, onChange: (v) => {
                const cleaned = v.replace(/\D/g, "").slice(0, 10);
                setFormData({ ...formData, contactNumber: cleaned });
            }
        },
        {
            label: "Role", type: "custom", render: () => (
                <select
                    className="input-field"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    style={{ width: "100%", padding: "12px", background: "var(--bg-primary)" }}
                >
                    <option value="OPERATOR">OPERATOR</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="ADMIN">ADMIN</option>
                </select>
            )
        },
    ];

    if (formData.role === "OPERATOR") {
        fields.push({
            label: "Specialty", type: "custom", render: () => (
                <select
                    className="input-field"
                    value={formData.specialty || ""}
                    onChange={(e) => setFormData({ ...formData, specialty: e.target.value || null })}
                    style={{ width: "100%", padding: "12px", background: "var(--bg-primary)" }}
                >
                    <option value="">General (All tasks)</option>
                    <option value="PICKING">PICKING</option>
                    <option value="PACKING">PACKING</option>
                    <option value="PUTAWAY">PUTAWAY</option>
                    <option value="RELOCATION">RELOCATION</option>
                </select>
            )
        });
    }

    const formConfig = {
        title: editingUser ? "Edit User" : "Add Member",
        submitLabel: editingUser ? "Update" : "Create",
        fields: fields,
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case "ACTIVE": return <UserCheck size={16} />;
            case "SUSPENDED": return <UserX size={16} />;
            case "INACTIVE": return <Settings size={16} />;
            case "PENDING": return <Clock size={16} />;
            default: return <UserX size={16} />;
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "ACTIVE": return { color: "#10b981", background: "rgba(16, 185, 129, 0.1)" };
            case "SUSPENDED": return { color: "#ef4444", background: "rgba(239, 68, 68, 0.1)" };
            case "INACTIVE": return { color: "var(--text-secondary)", background: "rgba(255, 255, 255, 0.05)" };
            case "PENDING": return { color: "#f59e0b", background: "rgba(245, 158, 11, 0.1)" };
            default: return { color: "var(--text-secondary)", background: "rgba(255, 255, 255, 0.05)" };
        }
    };

    const TABS = ["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING", "DELETED"];

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Team Members</h1>
                    <p style={styles.subtitle}>Manage access and roles for your warehouse personnel.</p>
                </div>
                <button className="btn-primary" style={styles.addBtn} onClick={() => setShowModal(true)}>
                    <Plus size={18} /> Add Member
                </button>
            </div>

            <div className="glass-panel" style={styles.mainCard}>
                
                {/* Tabs */}
                <div style={styles.tabs}>
                    {TABS.map((tab) => (
                        <button
                            key={tab}
                            style={{
                                ...styles.tab,
                                background: activeTab === tab ? "rgba(59, 130, 246, 0.15)" : "transparent",
                                color: activeTab === tab ? "var(--accent-primary)" : "var(--text-secondary)",
                                borderBottom: activeTab === tab ? "2px solid var(--accent-primary)" : "2px solid transparent"
                            }}
                            onClick={() => {
                                setActiveTab(tab);
                                setPage(0);
                            }}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Toolbar */}
                <div style={styles.toolbar}>
                    <div style={styles.searchWrapper}>
                        <Search size={18} color="var(--text-secondary)" style={styles.searchIcon} />
                        <input
                            className="input-field"
                            placeholder="Search by name or email..."
                            value={filters.query}
                            onChange={(e) => {
                                setFilters({ ...filters, query: e.target.value });
                                setPage(0);
                            }}
                            style={styles.searchInput}
                        />
                    </div>

                    <div style={styles.filterWrapper}>
                        <Filter size={18} color="var(--text-secondary)" style={styles.filterIcon} />
                        <select
                            className="input-field"
                            value={filters.role}
                            onChange={(e) => {
                                setFilters({ ...filters, role: e.target.value });
                                setPage(0);
                            }}
                            style={styles.filterSelect}
                        >
                            <option value="">All Roles</option>
                            <option value="OPERATOR">OPERATOR</option>
                            <option value="MANAGER">MANAGER</option>
                            <option value="ADMIN">ADMIN</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div style={styles.tableWrapper}>
                    {loading ? (
                        <div style={{textAlign:'center', padding:'40px', color:'var(--text-secondary)'}}>Loading personnel data...</div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>ID</th>
                                    <th style={styles.th}>User</th>
                                    <th style={styles.th}>Contact</th>
                                    <th style={styles.th}>Role</th>
                                    <th style={styles.th}>Status</th>
                                    <th style={styles.th}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" style={styles.emptyState}>No users found in this category.</td>
                                    </tr>
                                ) : (
                                    users.map((u) => (
                                        <tr key={u.id} style={styles.tr}>
                                            <td style={styles.td}>
                                                <div style={styles.idCell}>
                                                    <span>{u.id?.slice(0, 6)}...</span>
                                                    <button style={styles.copyBtn} onClick={() => copyId(u.id)} title="Copy ID">
                                                        <Copy size={14} />
                                                    </button>
                                                </div>
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{display:'flex', flexDirection:'column'}}>
                                                    <span style={{fontWeight:'600'}}>{u.name}</span>
                                                    <span style={{fontSize:'12px', color:'var(--text-secondary)'}}>{u.email}</span>
                                                </div>
                                            </td>
                                            <td style={styles.td}>{u.contactNumber}</td>
                                            <td style={styles.td}>
                                                <div style={{display:'flex', flexDirection:'column', gap:'4px'}}>
                                                    <div style={styles.roleBadge}>
                                                        <ShieldCheck size={14} /> {u.role}
                                                    </div>
                                                    {u.role === "OPERATOR" && (
                                                        <span style={{
                                                            fontSize: '11px', 
                                                            color: 'var(--text-secondary)',
                                                            background: 'rgba(255,255,255,0.05)',
                                                            padding: '2px 8px',
                                                            borderRadius: '4px',
                                                            width: 'fit-content'
                                                        }}>
                                                            {u.specialty ? `Specialty: ${u.specialty}` : "Specialty: General"}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td style={styles.td}>
                                                 <div style={{display:'flex', gap:'8px', alignItems:'center'}}>
                                                     <span style={{...styles.statusBadge, ...getStatusStyle(u.status)}}>
                                                         {getStatusIcon(u.status)} {u.status}
                                                     </span>
                                                     <select
                                                         className="input-field"
                                                         value={u.status}
                                                         onChange={(e) => handleStatusChange(u.id, e.target.value)}
                                                         style={{
                                                             padding: "4px 8px",
                                                             fontSize: "12px",
                                                             height: "auto",
                                                             width: "115px",
                                                             background: "rgba(255, 255, 255, 0.05)",
                                                             border: "1px solid rgba(255, 255, 255, 0.1)",
                                                             borderRadius: "6px",
                                                             color: "var(--text-primary)",
                                                             cursor: "pointer",
                                                         }}
                                                     >
                                                         <option value="ACTIVE" style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}>ACTIVE</option>
                                                         <option value="INACTIVE" style={{ background: "var(--bg-primary)", color: "var(--text-secondary)" }}>INACTIVE</option>
                                                         <option value="SUSPENDED" style={{ background: "var(--bg-primary)", color: "#ef4444" }}>SUSPENDED</option>
                                                         <option value="PENDING" style={{ background: "var(--bg-primary)", color: "#f59e0b" }}>PENDING</option>
                                                         <option value="DELETED" style={{ background: "var(--bg-primary)", color: "var(--text-secondary)" }}>DELETED</option>
                                                     </select>
                                                 </div>
                                            </td>
                                            <td style={styles.td}>
                                                <button className="btn-secondary" style={styles.editBtn} onClick={() => handleEdit(u)}>
                                                    Edit
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pagination */}
                {!loading && users.length > 0 && (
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
                    <div className="glass-panel animate-fade-in" style={styles.modal}>
                        <DynamicForm
                            config={formConfig}
                            onSubmit={handleSubmit}
                            onCancel={resetForm}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

const styles = {
    container: { display: "flex", flexDirection: "column", gap: "24px" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" },
    title: { fontSize: "28px", fontWeight: "700", marginBottom: "4px" },
    subtitle: { color: "var(--text-secondary)", fontSize: "15px" },
    addBtn: { display: "flex", alignItems: "center", gap: "8px", padding: "10px 20px" },

    mainCard: { display: "flex", flexDirection: "column", padding: "0" },
    
    tabs: { display: "flex", overflowX: "auto", borderBottom: "1px solid var(--glass-border)", padding: "0 16px" },
    tab: { padding: "16px 20px", border: "none", cursor: "pointer", fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", transition: "all 0.2s" },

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
    
    idCell: { display: "flex", alignItems: "center", gap: "8px", fontFamily: "monospace", color: "var(--text-secondary)", background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", width: "fit-content" },
    copyBtn: { background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", display: "flex", padding: "2px", transition: "color 0.2s" },
    
    roleBadge: { display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(59, 130, 246, 0.1)", color: "#60a5fa", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600" },
    statusBadge: { display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600" },
    
    editBtn: { padding: "6px 12px", fontSize: "13px" },
    
    pagination: { display: "flex", justifyContent: "center", alignItems: "center", gap: "16px", padding: "16px", borderTop: "1px solid var(--glass-border)" },
    pageBtn: { padding: "8px 16px", fontSize: "13px" },
    pageInfo: { fontSize: "14px", color: "var(--text-secondary)" },
    
    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },
    
    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%", maxWidth: "400px" },
};