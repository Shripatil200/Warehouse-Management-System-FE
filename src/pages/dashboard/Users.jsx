import { useEffect, useState } from "react";
import DynamicForm from "../../components/DynamicForm";
import Table from "../../components/ui/Table";
import CustomDropdown from "../../components/CustomDropdown";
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

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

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
            setTotalPages(res?.totalPages || 0);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (editingUser) {
            await updateUser(editingUser.id, { ...formData, warehouseId });
        } else {
            await createUser({ ...formData, warehouseId });
        }
        resetForm();
        loadUsers();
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
            name: u.name || "",
            email: u.email || "",
            contactNumber: u.contactNumber || "",
            role: u.role || "EMPLOYEE",
        });
        setEditingUser(u);
        setShowModal(true);
    };

    const handleStatusChange = async (id, status) => {
        await updateUserStatus(id, status);
        loadUsers();
    };

    const copyId = (id) => navigator.clipboard.writeText(id);

    const columns = [
        {
            header: "ID",
            accessor: "id",
            render: (u) => (
                <div style={styles.idCell}>
                    {u.id?.slice(0, 6)}...
                    <button style={styles.copyBtn} onClick={() => copyId(u.id)}>
                        <FiCopy size={14} />
                    </button>
                </div>
            ),
        },
        { header: "Name", accessor: "name" },
        { header: "Email", accessor: "email" },
        { header: "Contact", accessor: "contactNumber" },
        { header: "Role", accessor: "role" },

        {
            header: "Status",
            accessor: "status",
            render: (u) => (
                <div style={getStatusStyle(u.status)}>
                    <CustomDropdown
                        value={u.status}
                        options={[
                            { label: "ACTIVE", value: "ACTIVE" },
                            { label: "SUSPENDED", value: "SUSPENDED" },
                            { label: "INACTIVE", value: "INACTIVE" },
                            { label: "PENDING", value: "PENDING" },
                            { label: "DELETED", value: "DELETED" },
                        ]}
                        onChange={(val) => handleStatusChange(u.id, val)}
                        width="130px"
                    />
                </div>
            ),
        },

        {
            header: "Actions",
            accessor: "actions",
            render: (u) => (
                <div style={{ display: "flex", gap: "8px" }}>
                    <button style={styles.editBtn} onClick={() => handleEdit(u)}>
                        Edit
                    </button>
                    <button style={styles.deleteBtn}>Delete</button>
                </div>
            ),
        },
    ];

    const formConfig = {
        title: editingUser ? "Edit User" : "Add Member",
        submitLabel: editingUser ? "Update" : "Create",
        fields: [
            {
                label: "Name",
                type: "text",
                value: formData.name,
                onChange: (v) => setFormData({ ...formData, name: v }),
            },
            {
                label: "Email",
                type: "email",
                value: formData.email,
                onChange: (v) => setFormData({ ...formData, email: v }),
            },
            {
                label: "Contact Number",
                type: "text",
                value: formData.contactNumber,
                onChange: (v) =>
                    setFormData({ ...formData, contactNumber: v }),
            },
            {
                label: "Role",
                type: "custom",
                render: () => (
                    <CustomDropdown
                        value={formData.role}
                        options={[
                            { label: "EMPLOYEE", value: "EMPLOYEE" },
                            { label: "MANAGER", value: "MANAGER" },
                            { label: "ADMIN", value: "ADMIN" },
                        ]}
                        onChange={(val) =>
                            setFormData({ ...formData, role: val })
                        }
                        width="100%"
                    />
                ),
            },
        ],
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h2>People</h2>
                    <p style={styles.subtitle}>
                        Manage your organization’s team
                    </p>
                </div>

                <button style={styles.addBtn} onClick={() => setShowModal(true)}>
                    + Add member
                </button>
            </div>

            <div style={styles.tabs}>
                {["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING", "DELETED"].map(
                    (tab) => (
                        <button
                            key={tab}
                            style={{
                                ...styles.tab,
                                ...(activeTab === tab ? styles.activeTab : {}),
                            }}
                            onClick={() => {
                                setActiveTab(tab);
                                setPage(0);
                            }}
                        >
                            {tab}
                        </button>
                    )
                )}
            </div>

            <div style={styles.toolbar}>
                <input
                    placeholder="Search users..."
                    style={styles.search}
                    onChange={(e) => {
                        setFilters({ ...filters, query: e.target.value });
                        setPage(0);
                    }}
                />

                <CustomDropdown
                    value={filters.role}
                    placeholder="All Roles"
                    options={[
                        { label: "All Roles", value: "" },
                        { label: "ADMIN", value: "ADMIN" },
                        { label: "MANAGER", value: "MANAGER" },
                        { label: "EMPLOYEE", value: "EMPLOYEE" },
                    ]}
                    onChange={(val) => {
                        setFilters({ ...filters, role: val });
                        setPage(0);
                    }}
                />
            </div>

            <div style={styles.card}>
                {loading ? (
                    <p>Loading...</p>
                ) : (
                    <>
                        <div style={styles.tableWrapper}>
                            <Table columns={columns} data={users} />
                        </div>

                        <div style={styles.pagination}>
                            <button disabled={page === 0} onClick={() => setPage(page - 1)}>
                                Prev
                            </button>

                            <span>
                                Page {page + 1} of {totalPages}
                            </span>

                            <button
                                disabled={page + 1 >= totalPages}
                                onClick={() => setPage(page + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </>
                )}
            </div>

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

/* STYLES */

const styles = {
    container: { padding: "20px", background: "#f3f4f6" },

    header: { display: "flex", justifyContent: "space-between", marginBottom: "20px" },

    subtitle: { fontSize: "13px", color: "#6b7280" },

    addBtn: {
        background: "#6366f1",
        color: "#fff",
        padding: "10px 18px",
        borderRadius: "12px",
        border: "none",
        height: "40px",
        display: "flex",
        alignItems: "center",
    },

    tabs: {
        display: "flex",
        gap: "10px",
        marginBottom: "16px",
        overflowX: "auto",
        paddingRight: "20px",
    },

    tab: {
        padding: "8px 14px",
        borderRadius: "999px",
        border: "1px solid #ddd",
    },

    activeTab: { background: "#6366f1", color: "#fff" },

    toolbar: { display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "20px" },

    search: {
        flex: "1 1 65%",
        maxWidth: "700px",
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid #ddd",
    },

    card: { background: "#fff", padding: "20px", borderRadius: "12px" },

    tableWrapper: { overflowX: "auto", maxHeight: "70vh" },

    pagination: {
        display: "flex",
        justifyContent: "center",
        gap: "12px",
        marginTop: "16px",
    },

    idCell: { display: "flex", gap: "6px" },

    editBtn: { background: "#10b981", color: "#fff", padding: "6px 12px", borderRadius: "6px", border: "none" },

    deleteBtn: { background: "#ef4444", color: "#fff", padding: "6px 12px", borderRadius: "6px", border: "none" },

    copyBtn: { background: "transparent", border: "none" },

    overlay: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
    },

    modal: {
        background: "#fff",
        padding: "24px",
        borderRadius: "14px",
        width: "90%",
        maxWidth: "420px",
        overflow: "visible",
    },
};

function getStatusStyle(status) {
    switch (status) {
        case "ACTIVE": return { padding: "4px", borderRadius: "8px", background: "#dcfce7" };
        case "SUSPENDED": return { padding: "4px", borderRadius: "8px", background: "#fee2e2" };
        case "INACTIVE": return { padding: "4px", borderRadius: "8px", background: "#e5e7eb" };
        case "PENDING": return { padding: "4px", borderRadius: "8px", background: "#fef9c3" };
        default: return {};
    }
}