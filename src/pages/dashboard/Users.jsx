import { useEffect, useState } from "react";
import DynamicForm from "../../components/DynamicForm";
import { FiCopy } from "react-icons/fi";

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

    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        contactNumber: "",
        role: "EMPLOYEE",
    });

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const warehouseId = user?.warehouseId;

    useEffect(() => {
        loadUsers();
    }, [activeTab, filters]);

    const loadUsers = async () => {
        try {
            setLoading(true);

            const res = await searchUsers({
                ...(filters.query && { query: filters.query }),
                ...(filters.role && { role: filters.role }),
                status: activeTab,
            });

            setUsers(res?.content || []);
        } catch (err) {
            console.error(err);
            setUsers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        try {
            if (!warehouseId) return alert("Warehouse missing");

            if (editingUser) {
                await updateUser(editingUser.id, {
                    ...formData,
                    warehouseId,
                });
            } else {
                await createUser({
                    ...formData,
                    warehouseId,
                });
            }

            resetForm();
        } catch (err) {
            alert(err.message);
        }
    };

    const resetForm = () => {
        setShowModal(false);
        setEditingUser(null);
        setFormData({
            name: "",
            email: "",
            contactNumber: "",
            role: "EMPLOYEE",
        });
    };

    const handleEdit = (u) => {
        setFormData({
            name: u.name,
            email: u.email,
            contactNumber: u.contactNumber,
            role: u.role,
        });

        setEditingUser(u);
        setShowModal(true);
    };

    const handleStatusChange = async (id, status) => {
        if (status === "DELETED") {
            if (!window.confirm("Delete this user?")) return;
        }

        await updateUserStatus(id, status);
        loadUsers();
    };

    const copyId = (id) => {
        navigator.clipboard.writeText(id);
    };

    const formConfig = {
        title: editingUser ? "Edit User" : "Add Member",
        fields: [
            { label: "Name", type: "text", value: formData.name, onChange: (v) => setFormData({ ...formData, name: v }) },
            { label: "Email", type: "email", value: formData.email, onChange: (v) => setFormData({ ...formData, email: v }) },
            { label: "Contact Number", type: "text", value: formData.contactNumber, onChange: (v) => setFormData({ ...formData, contactNumber: v }) },
            { label: "Role", type: "select", options: ["EMPLOYEE", "MANAGER", "ADMIN"], value: formData.role, onChange: (v) => setFormData({ ...formData, role: v }) },
        ],
    };

    return (
        <div style={styles.container}>
            {/* HEADER */}
            <div style={styles.header}>
                <div>
                    <h2 style={{ margin: 0 }}>People</h2>
                    <p style={styles.subtitle}>Manage your organization’s team</p>
                </div>

                <button style={styles.addBtn} onClick={() => setShowModal(true)}>
                    + Add member
                </button>
            </div>

            {/* TABS */}
            <div style={styles.tabs}>
                {["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING", "DELETED"].map((tab) => (
                    <button
                        key={tab}
                        style={{
                            ...styles.tab,
                            ...(activeTab === tab ? styles.activeTab : {}),
                        }}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* SEARCH */}
            <div style={styles.toolbar}>
                <input
                    placeholder="Search by ID, name, or contact..."
                    style={styles.search}
                    onChange={(e) =>
                        setFilters({ ...filters, query: e.target.value })
                    }
                />

                <select
                    style={styles.select}
                    onChange={(e) =>
                        setFilters({ ...filters, role: e.target.value })
                    }
                >
                    <option value="">All Roles</option>
                    <option>ADMIN</option>
                    <option>MANAGER</option>
                    <option>EMPLOYEE</option>
                </select>

                <button style={styles.searchBtn} onClick={loadUsers}>
                    Search
                </button>
            </div>

            {/* TABLE */}
            <div style={styles.card}>
                {loading ? (
                    <p>Loading...</p>
                ) : (
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.thSmall}>ID</th>
                                <th style={styles.th}>Name</th>
                                <th style={styles.th}>Email</th>
                                <th style={styles.th}>Contact</th>
                                <th style={styles.th}>Role</th>
                                <th style={styles.th}>Status</th>
                                <th style={styles.th}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.map((u) => (
                                <tr key={u.id}>
                                    <td style={styles.tdSmall}>
                                        {u.id.slice(0, 6)}...
                                        <button
                                            style={styles.copyBtn}
                                            onClick={() => copyId(u.id)}
                                        >
                                            <FiCopy size={14} />
                                        </button>
                                    </td>

                                    <td style={styles.td}>{u.name}</td>
                                    <td style={styles.td}>{u.email}</td>
                                    <td style={styles.td}>{u.contactNumber}</td>
                                    <td style={styles.td}>{u.role}</td>

                                    <td style={styles.td}>
                                        <select
                                            value={u.status}
                                            onChange={(e) =>
                                                handleStatusChange(u.id, e.target.value)
                                            }
                                            style={{
                                                ...styles.statusSelect,
                                                ...getStatusStyle(u.status),
                                            }}
                                        >
                                            <option value="ACTIVE">ACTIVE</option>
                                            <option value="SUSPENDED">SUSPENDED</option>
                                            <option value="INACTIVE">INACTIVE</option>
                                            <option value="PENDING">PENDING</option>
                                            <option value="DELETED">DELETE</option>
                                        </select>
                                    </td>

                                    <td style={styles.td}>
                                        <button style={styles.editBtn} onClick={() => handleEdit(u)}>Edit</button>
                                        <button style={styles.deleteBtn} onClick={() => handleStatusChange(u.id, "DELETED")}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* MODAL */}
            {showModal && (
                <div style={styles.overlay}>
                    <div style={styles.modal}>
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

/* CLEAN STYLES */

const styles = {
    container: {
        padding: "24px",
        background: "#f3f4f6",
        minHeight: "100vh",
    },

    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
    },

    subtitle: {
        fontSize: "13px",
        color: "#6b7280",
    },

    addBtn: {
        background: "#6366f1",
        color: "#fff",
        padding: "10px 18px",
        borderRadius: "10px",
        border: "none",
        cursor: "pointer",
        fontWeight: "500",
    },

    tabs: {
        display: "flex",
        gap: "10px",
        marginBottom: "16px",
    },

    tab: {
        padding: "8px 14px",
        borderRadius: "999px",
        border: "1px solid #ddd",
        background: "#fff",
        cursor: "pointer",
    },

    activeTab: {
        background: "#6366f1",
        color: "#fff",
        border: "none",
    },

    toolbar: {
        display: "flex",
        gap: "10px",
        marginBottom: "16px",
    },

    search: {
        flex: 1,
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid #ddd",
    },

    select: {
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid #ddd",
    },

    searchBtn: {
        background: "#6366f1",
        color: "#fff",
        padding: "10px 14px",
        borderRadius: "8px",
        border: "none",
    },

    card: {
        background: "#fff",
        padding: "16px",
        borderRadius: "12px",
    },

    table: {
        width: "100%",
        borderCollapse: "collapse",
    },

    th: {
        textAlign: "left",
        padding: "12px",
        fontSize: "13px",
        color: "#6b7280",
    },

    thSmall: {
        width: "120px",
        padding: "12px",
    },

    td: {
        padding: "12px",
        verticalAlign: "middle",
    },

    tdSmall: {
        padding: "12px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
    },

    statusSelect: {
        padding: "6px 12px",
        borderRadius: "999px",
        border: "1px solid #d1d5db",
        fontSize: "12px",
        appearance: "none",
        cursor: "pointer",
    },

    editBtn: {
        background: "#10b981",
        color: "#fff",
        padding: "6px 10px",
        borderRadius: "6px",
        border: "none",
        marginRight: "6px",
        cursor: "pointer",
    },

    deleteBtn: {
        background: "#ef4444",
        color: "#fff",
        padding: "6px 10px",
        borderRadius: "6px",
        border: "none",
        cursor: "pointer",
    },

    copyBtn: {
        background: "transparent",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        color: "#6b7280",
    },

    overlay: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    },

    modal: {
        background: "#fff",
        padding: "20px",
        borderRadius: "12px",
        width: "350px",
    },
};

function getStatusStyle(status) {
    switch (status) {
        case "ACTIVE":
            return { background: "#dcfce7", color: "#166534" };
        case "SUSPENDED":
            return { background: "#fee2e2", color: "#991b1b" };
        case "INACTIVE":
            return { background: "#e5e7eb", color: "#374151" };
        case "PENDING":
            return { background: "#fef9c3", color: "#854d0e" };
        case "DELETED":
            return { background: "#e0e7ff", color: "#1e3a8a" };
        default:
            return {};
    }
}