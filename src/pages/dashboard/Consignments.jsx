import { useEffect, useState } from "react";
import { 
    Boxes, Plus, Check, X, ShieldAlert, Calendar, DollarSign, FileText, 
    ChevronRight, ArrowRight, User, Trash2, Layers, AlertCircle 
} from "lucide-react";
import { 
    getConsignmentAgreements, 
    createConsignmentAgreement, 
    approveConsignmentAgreement, 
    rejectConsignmentAgreement, 
    terminateConsignmentAgreement, 
    getConsignmentSettlements, 
    triggerConsignmentSettlement, 
    approveConsignmentSettlement, 
    markConsignmentSettlementPaid,
    getSettlementsForAgreement
} from "../../services/consignmentService";
import { 
    getAllBinRentals, 
    createBinRental, 
    closeBinRental, 
    generateBinRentalPayment, 
    markBinRentalPaymentPaid 
} from "../../services/binRentalService";
import { getAllSuppliers } from "../../services/supplierService";
import { getProducts } from "../../services/inventoryService";
import Card from "../../components/ui/Card";
import DynamicForm from "../../components/DynamicForm";
import Snackbar from "../../components/Snackbar";

export default function Consignments() {
    const [activeTab, setActiveTab] = useState("AGREEMENTS");

    // Agreements states
    const [agreements, setAgreements] = useState([]);
    const [agreementLoading, setAgreementLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState("");
    const [showAgreementModal, setShowAgreementModal] = useState(false);
    const [showSettlementTriggerModal, setShowSettlementTriggerModal] = useState(false);
    const [selectedAgreement, setSelectedAgreement] = useState(null);
    const [viewingAgreementDetails, setViewingAgreementDetails] = useState(null);
    const [agreementSettlements, setAgreementSettlements] = useState([]);
    const [agreementPage, setAgreementPage] = useState(0);
    const [totalAgreementPages, setTotalAgreementPages] = useState(1);

    // Settlements pagination states
    const [settlementPage, setSettlementPage] = useState(0);
    const [totalSettlementPages, setTotalSettlementPages] = useState(1);

    // Create Agreement form state
    const [suppliers, setSuppliers] = useState([]);
    const [agreementForm, setAgreementForm] = useState({
        supplierId: "",
        warehouseCommissionPct: 10,
        effectiveFrom: new Date().toISOString().split('T')[0],
        effectiveTo: "",
        settlementCycleDays: 30,
        notes: "",
        products: []
    });
    
    // Product catalog state inside Agreement creation
    const [catalogProducts, setCatalogProducts] = useState([]);
    const [selectedProductDetails, setSelectedProductDetails] = useState({
        productId: "",
        name: "",
        mrp: 100,
        floorPrice: 80
    });

    // Settlements states
    const [settlements, setSettlements] = useState([]);
    const [settlementLoading, setSettlementLoading] = useState(false);
    const [settlementStatusFilter, setSettlementStatusFilter] = useState("");
    const [settlementForm, setSettlementForm] = useState({
        agreementId: "",
        managerNotes: ""
    });

    // Bin rentals states
    const [rentals, setRentals] = useState([]);
    const [rentalsLoading, setRentalsLoading] = useState(false);
    const [showRentalModal, setShowRentalModal] = useState(false);
    const [rentalForm, setRentalForm] = useState({
        supplierId: "",
        storageBinId: "",
        rentalRatePerDay: 10,
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        notes: ""
    });

    // Rental billing payment states
    const [selectedRental, setSelectedRental] = useState(null);
    const [billingDates, setBillingDates] = useState({
        from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        to: new Date().toISOString().split('T')[0]
    });

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });

    useEffect(() => {
        loadSuppliers();
        loadCatalogProducts();
    }, []);

    useEffect(() => {
        setAgreementPage(0);
        setSettlementPage(0);
    }, [activeTab]);

    useEffect(() => {
        if (activeTab === "AGREEMENTS") loadAgreements();
        if (activeTab === "SETTLEMENTS") loadSettlements();
        if (activeTab === "RENTALS") loadRentals();
    }, [activeTab, statusFilter, settlementStatusFilter, agreementPage, settlementPage]);

    // Load helpers
    const loadSuppliers = async () => {
        try {
            const res = await getAllSuppliers({ size: 100 });
            setSuppliers(res.data?.content || []);
        } catch (err) {
            console.error("Error loading suppliers:", err);
        }
    };

    const loadCatalogProducts = async () => {
        try {
            const res = await getProducts({ size: 100 });
            setCatalogProducts(res.data?.content || []);
        } catch (err) {
            console.error("Error loading products:", err);
        }
    };

    const loadAgreements = async () => {
        setAgreementLoading(true);
        try {
            const res = await getConsignmentAgreements({
                status: statusFilter || undefined,
                page: agreementPage,
                size: 10
            });
            setAgreements(res.data?.content || []);
            setTotalAgreementPages(res.data?.page?.totalPages !== undefined ? res.data.page.totalPages : (res.data?.totalPages || 1));
        } catch (err) {
            console.error("Error loading agreements:", err);
        } finally {
            setAgreementLoading(false);
        }
    };

    const loadSettlements = async () => {
        setSettlementLoading(true);
        try {
            const res = await getConsignmentSettlements({
                status: settlementStatusFilter || undefined,
                page: settlementPage,
                size: 10
            });
            setSettlements(res.data?.content || []);
            setTotalSettlementPages(res.data?.page?.totalPages !== undefined ? res.data.page.totalPages : (res.data?.totalPages || 1));
        } catch (err) {
            console.error("Error loading settlements:", err);
        } finally {
            setSettlementLoading(false);
        }
    };

    const loadRentals = async () => {
        setRentalsLoading(true);
        try {
            const res = await getAllBinRentals();
            setRentals(res.data || []);
        } catch (err) {
            console.error("Error loading bin rentals:", err);
        } finally {
            setRentalsLoading(false);
        }
    };

    const addProductToAgreement = () => {
        if (!selectedProductDetails.productId) {
            return showSnackbar("Please select a product definition", "error");
        }
        if (agreementForm.products.some(p => p.productId === selectedProductDetails.productId)) {
            return showSnackbar("Product already added to agreement", "error");
        }
        setAgreementForm({
            ...agreementForm,
            products: [...agreementForm.products, { ...selectedProductDetails }]
        });
        setSelectedProductDetails({ productId: "", name: "", mrp: 100, floorPrice: 80 });
    };

    const removeProductFromAgreement = (productId) => {
        setAgreementForm({
            ...agreementForm,
            products: agreementForm.products.filter(p => p.productId !== productId)
        });
    };

    // Agreement handlers
    const handleCreateAgreement = async () => {
        try {
            if (!agreementForm.supplierId) return showSnackbar("Supplier is required", "error");
            if (agreementForm.products.length === 0) return showSnackbar("At least one product is required", "error");

            await createConsignmentAgreement(agreementForm);
            showSnackbar("Consignment agreement proposal submitted!", "success");
            setShowAgreementModal(false);
            setAgreementForm({
                supplierId: "",
                warehouseCommissionPct: 10,
                effectiveFrom: new Date().toISOString().split('T')[0],
                effectiveTo: "",
                settlementCycleDays: 30,
                notes: "",
                products: []
            });
            loadAgreements();
        } catch (err) {
            showSnackbar(err.response?.data?.message || "Failed to create agreement proposal", "error");
        }
    };

    const handleApproveAgreement = async (id) => {
        try {
            await approveConsignmentAgreement(id);
            showSnackbar("Agreement approved and active!", "success");
            loadAgreements();
        } catch (err) {
            showSnackbar("Failed to approve agreement", "error");
        }
    };

    const handleRejectAgreement = async (id) => {
        try {
            await rejectConsignmentAgreement(id);
            showSnackbar("Agreement proposal rejected.", "warning");
            loadAgreements();
        } catch (err) {
            showSnackbar("Failed to reject agreement", "error");
        }
    };

    const handleTerminateAgreement = async (id) => {
        const notes = prompt("Enter termination details (notes):");
        if (notes === null) return;
        try {
            await terminateConsignmentAgreement(id, notes);
            showSnackbar("Agreement terminated.", "warning");
            loadAgreements();
        } catch (err) {
            showSnackbar("Failed to terminate agreement", "error");
        }
    };

    // Settlement handlers
    const handleTriggerSettlement = async () => {
        try {
            if (!settlementForm.agreementId) return showSnackbar("Agreement is required", "error");
            await triggerConsignmentSettlement(settlementForm);
            showSnackbar("Consignment settlement cycle processed!", "success");
            setShowSettlementTriggerModal(false);
            setSettlementForm({ agreementId: "", managerNotes: "" });
            loadSettlements();
        } catch (err) {
            showSnackbar(err.response?.data?.message || "Failed to process settlement", "error");
        }
    };

    const handleApproveSettlement = async (id) => {
        try {
            await approveConsignmentSettlement(id, { managerNotes: "Approved by manager" });
            showSnackbar("Settlement approved!", "success");
            loadSettlements();
        } catch (err) {
            showSnackbar("Failed to approve settlement", "error");
        }
    };

    const handlePaySettlement = async (id) => {
        try {
            await markConsignmentSettlementPaid(id, { managerNotes: "Settlement payment cleared" });
            showSnackbar("Settlement marked as PAID!", "success");
            loadSettlements();
        } catch (err) {
            showSnackbar("Failed to close settlement payment", "error");
        }
    };

    const viewSettlementsForAgreement = async (agreement) => {
        setSelectedAgreement(agreement);
        try {
            const res = await getSettlementsForAgreement(agreement.id);
            setAgreementSettlements(res.data || []);
        } catch (err) {
            console.error("Failed to load settlements for agreement", err);
        }
    };

    // Bin Rental handlers
    const handleCreateRental = async () => {
        try {
            if (!rentalForm.supplierId) return showSnackbar("Supplier is required", "error");
            if (!rentalForm.storageBinId) return showSnackbar("Bin ID is required", "error");

            await createBinRental({
                ...rentalForm,
                rentalRatePerDay: Number(rentalForm.rentalRatePerDay)
            });
            showSnackbar("Bin rental successfully active!", "success");
            setShowRentalModal(false);
            setRentalForm({
                supplierId: "",
                storageBinId: "",
                rentalRatePerDay: 10,
                startDate: new Date().toISOString().split('T')[0],
                endDate: "",
                notes: ""
            });
            loadRentals();
        } catch (err) {
            showSnackbar(err.response?.data?.message || "Failed to start bin rental", "error");
        }
    };

    const handleCloseRental = async (id) => {
        if (!window.confirm("Are you sure you want to end this bin rental?")) return;
        try {
            await closeBinRental(id);
            showSnackbar("Bin rental closed", "warning");
            loadRentals();
        } catch (err) {
            showSnackbar("Failed to close bin rental", "error");
        }
    };

    const handleGenerateRentalPayment = async () => {
        if (!selectedRental) return;
        try {
            await generateBinRentalPayment(selectedRental.id, billingDates.from, billingDates.to);
            showSnackbar("Rental payment invoice generated!", "success");
            // Refresh rental payments list by reloading rentals
            loadRentals();
            setSelectedRental(null);
        } catch (err) {
            showSnackbar(err.response?.data?.message || "Failed to generate billing payment", "error");
        }
    };

    const handleMarkRentalPaymentPaid = async (paymentId) => {
        try {
            await markBinRentalPaymentPaid(paymentId);
            showSnackbar("Rental payment marked as PAID!", "success");
            loadRentals();
            setSelectedRental(null);
        } catch (err) {
            showSnackbar("Failed to update payment status", "error");
        }
    };

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const getAgreementStatusStyle = (status) => {
        switch (status) {
            case "PENDING_APPROVAL": return { background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" };
            case "ACTIVE": return { background: "rgba(16, 185, 129, 0.1)", color: "#10b981" };
            case "REJECTED": return { background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" };
            case "TERMINATED": return { background: "rgba(255, 255, 255, 0.05)", color: "var(--text-secondary)" };
            default: return { background: "rgba(255, 255, 255, 0.05)", color: "var(--text-secondary)" };
        }
    };

    const getSettlementStatusStyle = (status) => {
        switch (status) {
            case "PENDING": return { background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" };
            case "APPROVED": return { background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" };
            case "PAID": return { background: "rgba(16, 185, 129, 0.1)", color: "#10b981" };
            default: return { background: "rgba(255, 255, 255, 0.05)", color: "var(--text-secondary)" };
        }
    };

    const selectedSupplierObj = suppliers.find(s => s.id === agreementForm.supplierId);
    const supplierCategoryIds = selectedSupplierObj?.categoryIds || [];
    const displayedProducts = catalogProducts.filter(p => {
        if (!agreementForm.supplierId) return true;
        if (!supplierCategoryIds || supplierCategoryIds.length === 0) return true;
        return supplierCategoryIds.includes(p.categoryId);
    });

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Consignment & Rentals</h1>
                    <p style={styles.subtitle}>Manage shared inventory agreements, settle earnings, and administer bin rentals.</p>
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                    {activeTab === "AGREEMENTS" && (
                        <>
                            <button className="btn-secondary" style={styles.addBtn} onClick={() => setShowSettlementTriggerModal(true)}>
                                <DollarSign size={18} /> Trigger Settlement
                            </button>
                            <button className="btn-primary" style={styles.addBtn} onClick={() => setShowAgreementModal(true)}>
                                <Plus size={18} /> Proposal
                            </button>
                        </>
                    )}
                    {activeTab === "RENTALS" && (
                        <button className="btn-primary" style={styles.addBtn} onClick={() => setShowRentalModal(true)}>
                            <Plus size={18} /> Rent Bin
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div style={styles.tabs}>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "AGREEMENTS" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "AGREEMENTS" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "AGREEMENTS" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("AGREEMENTS")}
                >
                    Consignment Agreements
                </button>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "SETTLEMENTS" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "SETTLEMENTS" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "SETTLEMENTS" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("SETTLEMENTS")}
                >
                    Settlements Ledger
                </button>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "RENTALS" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "RENTALS" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "RENTALS" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("RENTALS")}
                >
                    Bin Storage Rentals
                </button>
            </div>

            {/* AGREEMENTS TAB */}
            {activeTab === "AGREEMENTS" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    <div className="glass-panel" style={styles.mainCard}>
                        <div style={styles.toolbar}>
                            <select
                                className="input-field"
                                value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setAgreementPage(0); }}
                                style={{ maxWidth: "200px", appearance: "none" }}
                            >
                                <option value="">All Statuses</option>
                                <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="REJECTED">REJECTED</option>
                                <option value="TERMINATED">TERMINATED</option>
                            </select>
                        </div>

                        <div style={styles.tableWrapper}>
                            {agreementLoading ? (
                                <div style={styles.emptyState}>Loading agreements...</div>
                            ) : agreements.length === 0 ? (
                                <div style={styles.emptyState}>No consignment agreements found.</div>
                            ) : (
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.th}>Agreement ID</th>
                                            <th style={styles.th}>Supplier</th>
                                            <th style={styles.th}>Commission</th>
                                            <th style={styles.th}>Cycle</th>
                                            <th style={styles.th}>Validity</th>
                                            <th style={styles.th}>Status</th>
                                            <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {agreements.map((ag) => (
                                            <tr key={ag.id} style={styles.tr}>
                                                <td style={styles.td}>
                                                    <span style={styles.idBadge}>{ag.id.slice(0, 8).toUpperCase()}...</span>
                                                </td>
                                                <td style={{ ...styles.td, fontWeight: "600" }}>{ag.supplierCompanyName || ag.supplierId}</td>
                                                <td style={{ ...styles.td, color: "var(--accent-primary)", fontWeight: "bold" }}>{ag.warehouseCommissionPct}%</td>
                                                <td style={styles.td}>{ag.settlementCycleDays} Days</td>
                                                <td style={styles.td}>
                                                    <div style={{ fontSize: "13px" }}>
                                                        {ag.effectiveFrom} {ag.effectiveTo ? `to ${ag.effectiveTo}` : "(Open-ended)"}
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    <span style={{ ...styles.statusBadge, ...getAgreementStatusStyle(ag.status) }}>
                                                        {ag.status}
                                                    </span>
                                                </td>
                                                <td style={{ ...styles.td, textAlign: "right" }}>
                                                    <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                                        <button className="btn-secondary" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => setViewingAgreementDetails(ag)}>
                                                            Details
                                                        </button>
                                                        <button className="btn-secondary" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => viewSettlementsForAgreement(ag)}>
                                                            History
                                                        </button>
                                                        {ag.status === "PENDING_APPROVAL" && (
                                                            <>
                                                                <button style={{ ...styles.actionBtn, background: "rgba(16, 185, 129, 0.1)", color: "#10b981" }} onClick={() => handleApproveAgreement(ag.id)}>Approve</button>
                                                                <button style={{ ...styles.actionBtn, background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" }} onClick={() => handleRejectAgreement(ag.id)}>Reject</button>
                                                            </>
                                                        )}
                                                        {ag.status === "ACTIVE" && (
                                                            <button style={{ ...styles.actionBtn, background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" }} onClick={() => handleTerminateAgreement(ag.id)}>Terminate</button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                        {!agreementLoading && agreements.length > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)' }}>
                                <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={agreementPage === 0} onClick={() => setAgreementPage(agreementPage - 1)}>Previous</button>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Page {agreementPage + 1} of {Math.max(1, totalAgreementPages)}</span>
                                <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={agreementPage + 1 >= totalAgreementPages} onClick={() => setAgreementPage(agreementPage + 1)}>Next</button>
                            </div>
                        )}
                    </div>

                    {/* Historical settlements for selected agreement */}
                    {selectedAgreement && (
                        <div className="glass-panel" style={{ padding: "24px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
                                <h3>Settlements: {selectedAgreement.supplierCompanyName}</h3>
                                <button className="btn-secondary" style={{ padding: "4px 10px", fontSize: "12px" }} onClick={() => setSelectedAgreement(null)}>Clear</button>
                            </div>
                            <div style={styles.tableWrapper}>
                                {agreementSettlements.length === 0 ? (
                                    <div style={styles.emptyState}>No settlements processed for this agreement.</div>
                                ) : (
                                    <table style={styles.table}>
                                        <thead>
                                            <tr>
                                                <th style={styles.th}>Period</th>
                                                <th style={styles.th}>Total Sales</th>
                                                <th style={styles.th}>Commission</th>
                                                <th style={styles.th}>Net Yield</th>
                                                <th style={styles.th}>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {agreementSettlements.map((s) => (
                                                <tr key={s.id} style={styles.tr}>
                                                    <td style={styles.td}>{s.periodFrom} to {s.periodTo}</td>
                                                    <td style={{ ...styles.td, fontWeight: "600" }}>₹{s.totalGrossRevenue}</td>
                                                    <td style={{ ...styles.td, color: "var(--error)" }}>₹{s.totalWarehouseShare}</td>
                                                    <td style={{ ...styles.td, color: "var(--success)", fontWeight: "bold" }}>₹{s.totalSupplierPayout}</td>
                                                    <td style={styles.td}>
                                                        <span style={{ ...styles.statusBadge, ...getSettlementStatusStyle(s.status) }}>{s.status}</span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* SETTLEMENTS LEDGER TAB */}
            {activeTab === "SETTLEMENTS" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.toolbar}>
                        <select
                            className="input-field"
                            value={settlementStatusFilter}
                            onChange={(e) => { setSettlementStatusFilter(e.target.value); setSettlementPage(0); }}
                            style={{ maxWidth: "200px", appearance: "none" }}
                        >
                            <option value="">All Statuses</option>
                            <option value="PENDING">PENDING</option>
                            <option value="APPROVED">APPROVED</option>
                            <option value="PAID">PAID</option>
                        </select>
                    </div>

                    <div style={styles.tableWrapper}>
                        {settlementLoading ? (
                            <div style={styles.emptyState}>Loading settlements...</div>
                        ) : settlements.length === 0 ? (
                            <div style={styles.emptyState}>No settlements found.</div>
                        ) : (
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>ID</th>
                                        <th style={styles.th}>Agreement ID</th>
                                        <th style={styles.th}>Period</th>
                                        <th style={styles.th}>Total Sales</th>
                                        <th style={styles.th}>Net Yield</th>
                                        <th style={styles.th}>Status</th>
                                        <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {settlements.map((s) => (
                                        <tr key={s.id} style={styles.tr}>
                                            <td style={styles.td}>
                                                <span style={styles.idBadge}>{s.id.slice(0, 8).toUpperCase()}</span>
                                            </td>
                                            <td style={styles.td}>{s.agreementId?.slice(0, 8).toUpperCase()}...</td>
                                            <td style={styles.td}>{s.periodFrom} to {s.periodTo}</td>
                                            <td style={{ ...styles.td, fontWeight: "600" }}>₹{s.totalGrossRevenue}</td>
                                            <td style={{ ...styles.td, color: "var(--success)", fontWeight: "bold" }}>₹{s.totalSupplierPayout}</td>
                                            <td style={styles.td}>
                                                <span style={{ ...styles.statusBadge, ...getSettlementStatusStyle(s.status) }}>{s.status}</span>
                                            </td>
                                            <td style={{ ...styles.td, textAlign: "right" }}>
                                                <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                                    {s.status === "PENDING" && (
                                                        <button style={{ ...styles.actionBtn, background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" }} onClick={() => handleApproveSettlement(s.id)}>Approve Yield</button>
                                                    )}
                                                    {s.status === "APPROVED" && (
                                                        <button style={{ ...styles.actionBtn, background: "rgba(16, 185, 129, 0.1)", color: "#10b981" }} onClick={() => handlePaySettlement(s.id)}>Clear Payment</button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                    {!settlementLoading && settlements.length > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--glass-border)' }}>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={settlementPage === 0} onClick={() => setSettlementPage(settlementPage - 1)}>Previous</button>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '500' }}>Page {settlementPage + 1} of {Math.max(1, totalSettlementPages)}</span>
                            <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} disabled={settlementPage + 1 >= totalSettlementPages} onClick={() => setSettlementPage(settlementPage + 1)}>Next</button>
                        </div>
                    )}
                </div>
            )}

            {/* BIN RENTALS TAB */}
            {activeTab === "RENTALS" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    <div className="glass-panel" style={styles.mainCard}>
                        <div style={{ ...styles.tableWrapper, padding: "20px" }}>
                            {rentalsLoading ? (
                                <div style={styles.emptyState}>Loading bin rentals...</div>
                            ) : rentals.length === 0 ? (
                                <div style={styles.emptyState}>No bin rentals active in this warehouse.</div>
                            ) : (
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.th}>Rental ID</th>
                                            <th style={styles.th}>Supplier</th>
                                            <th style={styles.th}>Storage Bin</th>
                                            <th style={styles.th}>Rate / Day</th>
                                            <th style={styles.th}>Started</th>
                                            <th style={styles.th}>State</th>
                                            <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rentals.map((r) => (
                                            <tr key={r.id} style={styles.tr}>
                                                <td style={styles.td}>
                                                    <span style={styles.idBadge}>{r.id.slice(0, 8).toUpperCase()}</span>
                                                </td>
                                                <td style={{ ...styles.td, fontWeight: "600" }}>{r.supplierCompanyName || r.supplierId}</td>
                                                <td style={styles.td}><span style={styles.idBadge}>{r.storageBinCode || r.storageBinId}</span></td>
                                                <td style={{ ...styles.td, color: "var(--accent-primary)", fontWeight: "600" }}>₹{r.rentalRatePerDay}</td>
                                                <td style={styles.td}>{r.startDate}</td>
                                                <td style={styles.td}>
                                                    <span style={{
                                                        ...styles.statusBadge,
                                                        background: r.active ? "rgba(16, 185, 129, 0.1)" : "rgba(255,255,255,0.05)",
                                                        color: r.active ? "#10b981" : "var(--text-secondary)"
                                                    }}>
                                                        {r.active ? "ACTIVE" : "CLOSED"}
                                                    </span>
                                                </td>
                                                <td style={{ ...styles.td, textAlign: "right" }}>
                                                    <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                                        <button className="btn-secondary" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => setSelectedRental(r)}>
                                                            Bill Invoice
                                                        </button>
                                                        {r.active && (
                                                            <button style={{ ...styles.actionBtn, background: "rgba(239, 68, 68, 0.1)", color: "#ef4444" }} onClick={() => handleCloseRental(r.id)}>
                                                                Close
                                                            </button>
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

                    {/* Rental Details / Payment invoice generator */}
                    {selectedRental && (
                        <div className="glass-panel" style={{ padding: "24px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
                                <h3>Billing Ledger: {selectedRental.supplierCompanyName} (Bin: {selectedRental.storageBinCode})</h3>
                                <button className="btn-secondary" style={{ padding: "4px 10px", fontSize: "12px" }} onClick={() => setSelectedRental(null)}>Close Invoice Panel</button>
                            </div>
                            
                            {/* Invoice generate form */}
                            <div style={{ display: "flex", gap: "16px", alignItems: "flex-end", marginBottom: "30px", background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "8px", border: "1px solid var(--glass-border)" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                    <label style={styles.formLabel}>From Date</label>
                                    <input type="date" className="input-field" value={billingDates.from} onChange={(e) => setBillingDates({ ...billingDates, from: e.target.value })} />
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                    <label style={styles.formLabel}>To Date</label>
                                    <input type="date" className="input-field" value={billingDates.to} onChange={(e) => setBillingDates({ ...billingDates, to: e.target.value })} />
                                </div>
                                <button className="btn-primary" onClick={handleGenerateRentalPayment}>Generate Period Billing</button>
                            </div>

                            {/* List of payments */}
                            <h4 style={{ marginBottom: "12px", fontWeight: "600" }}>Generated Invoices</h4>
                            <div style={styles.tableWrapper}>
                                {(!selectedRental.payments || selectedRental.payments.length === 0) ? (
                                    <div style={styles.emptyState}>No invoice payments generated for this rental.</div>
                                ) : (
                                    <table style={styles.table}>
                                        <thead>
                                            <tr>
                                                <th style={styles.th}>Invoice ID</th>
                                                <th style={styles.th}>Billing Period</th>
                                                <th style={styles.th}>Rate</th>
                                                <th style={styles.th}>Total Amount</th>
                                                <th style={styles.th}>Status</th>
                                                <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedRental.payments.map((p) => (
                                                <tr key={p.id} style={styles.tr}>
                                                    <td style={styles.td}><span style={styles.idBadge}>{p.id.slice(0, 8).toUpperCase()}</span></td>
                                                    <td style={styles.td}>{p.billingStartDate} to {p.billingEndDate}</td>
                                                    <td style={styles.td}>₹{p.rentalRatePerDay}/day</td>
                                                    <td style={{ ...styles.td, fontWeight: "700", color: "var(--accent-primary)" }}>₹{p.amount}</td>
                                                    <td style={styles.td}>
                                                        <span style={{
                                                            ...styles.statusBadge,
                                                            background: p.status === "PAID" ? "rgba(16, 185, 129, 0.1)" : "rgba(245, 158, 11, 0.1)",
                                                            color: p.status === "PAID" ? "#10b981" : "#f59e0b"
                                                        }}>{p.status}</span>
                                                    </td>
                                                    <td style={{ ...styles.td, textAlign: "right" }}>
                                                        {p.status === "UNPAID" && (
                                                            <button style={{ ...styles.actionBtn, background: "rgba(16, 185, 129, 0.1)", color: "#10b981" }} onClick={() => handleMarkRentalPaymentPaid(p.id)}>
                                                                Mark Paid
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* AGREEMENT PROPOSAL MODAL */}
            {showAgreementModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
                        <h3 style={{ marginBottom: "20px" }}>Raise Consignment Proposal</h3>
                        
                        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                            <div>
                                <label style={styles.formLabel}>Supplier Company</label>
                                <select 
                                    className="input-field"
                                    value={agreementForm.supplierId}
                                    onChange={(e) => setAgreementForm({ 
                                        ...agreementForm, 
                                        supplierId: e.target.value,
                                        products: []
                                    })}
                                >
                                    <option value="">Select Supplier</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.companyName} ({s.name})</option>)}
                                </select>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                                <div>
                                    <label style={styles.formLabel}>Commission Percentage (%)</label>
                                    <input 
                                        type="number" 
                                        className="input-field" 
                                        value={agreementForm.warehouseCommissionPct}
                                        onChange={(e) => setAgreementForm({ ...agreementForm, warehouseCommissionPct: Number(e.target.value) })}
                                        min="0"
                                        max="100"
                                    />
                                </div>
                                <div>
                                    <label style={styles.formLabel}>Settlement Cycle (Days)</label>
                                    <input 
                                        type="number" 
                                        className="input-field" 
                                        value={agreementForm.settlementCycleDays}
                                        onChange={(e) => setAgreementForm({ ...agreementForm, settlementCycleDays: Number(e.target.value) })}
                                        min="1"
                                    />
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                                <div>
                                    <label style={styles.formLabel}>Effective From</label>
                                    <input 
                                        type="date" 
                                        className="input-field" 
                                        value={agreementForm.effectiveFrom}
                                        onChange={(e) => setAgreementForm({ ...agreementForm, effectiveFrom: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label style={styles.formLabel}>Effective To (Optional)</label>
                                    <input 
                                        type="date" 
                                        className="input-field" 
                                        value={agreementForm.effectiveTo}
                                        onChange={(e) => setAgreementForm({ ...agreementForm, effectiveTo: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={styles.formLabel}>Agreement Notes</label>
                                <input 
                                    type="text" 
                                    className="input-field" 
                                    placeholder="Brief terms or contract notes..."
                                    value={agreementForm.notes}
                                    onChange={(e) => setAgreementForm({ ...agreementForm, notes: e.target.value })}
                                />
                            </div>

                            {/* Section to select product definitions */}
                            <div style={{ borderTop: "1px solid var(--glass-border)", paddingTop: "16px" }}>
                                <h4 style={{ marginBottom: "12px", fontWeight: "600" }}>Linked Consignment Products</h4>
                                
                                <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                                    <div style={{ flex: 1 }}>
                                        <select 
                                            className="input-field"
                                            value={selectedProductDetails.productId}
                                            onChange={(e) => {
                                                const prodId = e.target.value;
                                                const selectedProd = displayedProducts.find(p => p.id === prodId);
                                                setSelectedProductDetails({
                                                    ...selectedProductDetails,
                                                    productId: prodId,
                                                    name: selectedProd ? selectedProd.name : ""
                                                });
                                            }}
                                            style={{ width: "100%", padding: "12px", background: "var(--bg-primary)" }}
                                        >
                                            <option value="">Select Product</option>
                                            {displayedProducts.map(p => (
                                                <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <input 
                                        type="number" 
                                        className="input-field"
                                        placeholder="MRP"
                                        style={{ width: "90px" }}
                                        value={selectedProductDetails.mrp}
                                        onChange={(e) => setSelectedProductDetails({ ...selectedProductDetails, mrp: Number(e.target.value) })}
                                    />
                                    <input 
                                        type="number" 
                                        className="input-field"
                                        placeholder="Floor"
                                        style={{ width: "90px" }}
                                        value={selectedProductDetails.floorPrice}
                                        onChange={(e) => setSelectedProductDetails({ ...selectedProductDetails, floorPrice: Number(e.target.value) })}
                                    />
                                    <button type="button" className="btn-secondary" style={{ padding: "10px" }} onClick={addProductToAgreement}>Add</button>
                                </div>

                                {/* List of added products */}
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    {agreementForm.products.map((p, idx) => (
                                        <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.03)", padding: "10px 14px", borderRadius: "8px" }}>
                                            <span style={{ fontWeight: "500" }}>{p.name}</span>
                                            <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                                                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>MRP: ₹{p.mrp}</span>
                                                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>Floor: ₹{p.floorPrice}</span>
                                                <button style={{ background: "none", border: "none", cursor: "pointer" }} onClick={() => removeProductFromAgreement(p.productId)}>
                                                    <Trash2 size={16} color="var(--error)" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {agreementForm.products.length === 0 && (
                                        <p style={{ color: "var(--text-secondary)", fontSize: "13px", fontStyle: "italic", textAlign: "center" }}>No products added yet.</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", marginTop: "28px", justifyContent: "flex-end" }}>
                            <button className="btn-secondary" onClick={() => setShowAgreementModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleCreateAgreement}>Submit Proposal</button>
                        </div>
                    </div>
                </div>
            )}

            {/* TRIGGER SETTLEMENT MODAL */}
            {showSettlementTriggerModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "450px" }}>
                        <h3 style={{ marginBottom: "20px" }}>Process Settlement Cycle</h3>
                        
                        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                            <div>
                                <label style={styles.formLabel}>Consignment Agreement</label>
                                <select 
                                    className="input-field"
                                    value={settlementForm.agreementId}
                                    onChange={(e) => setSettlementForm({ ...settlementForm, agreementId: e.target.value })}
                                >
                                    <option value="">Select Agreement</option>
                                    {agreements.filter(a => a.status === "ACTIVE").map(a => (
                                        <option key={a.id} value={a.id}>{a.supplierCompanyName} ({a.id.slice(0,6)})</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label style={styles.formLabel}>Manager Notes</label>
                                <input 
                                    type="text"
                                    className="input-field"
                                    placeholder="Notes on this settlement period..."
                                    value={settlementForm.managerNotes}
                                    onChange={(e) => setSettlementForm({ ...settlementForm, managerNotes: e.target.value })}
                                />
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", marginTop: "24px", justifyContent: "flex-end" }}>
                            <button className="btn-secondary" onClick={() => setShowSettlementTriggerModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleTriggerSettlement}>Trigger Settlement</button>
                        </div>
                    </div>
                </div>
            )}

            {/* RENT BIN MODAL */}
            {showRentalModal && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "450px" }}>
                        <h3 style={{ marginBottom: "20px" }}>Rent Warehouse Storage Bin</h3>
                        
                        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                            <div>
                                <label style={styles.formLabel}>Supplier Partner</label>
                                <select 
                                    className="input-field"
                                    value={rentalForm.supplierId}
                                    onChange={(e) => setRentalForm({ ...rentalForm, supplierId: e.target.value })}
                                >
                                    <option value="">Select Supplier</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.companyName}</option>)}
                                </select>
                            </div>

                            <div>
                                <label style={styles.formLabel}>Storage Bin ID / Code</label>
                                <input 
                                    type="text" 
                                    className="input-field" 
                                    placeholder="e.g. BIN-AISLE-A1"
                                    value={rentalForm.storageBinId}
                                    onChange={(e) => setRentalForm({ ...rentalForm, storageBinId: e.target.value })}
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                                <div>
                                    <label style={styles.formLabel}>Daily Rate (₹)</label>
                                    <input 
                                        type="number" 
                                        className="input-field" 
                                        value={rentalForm.rentalRatePerDay}
                                        onChange={(e) => setRentalForm({ ...rentalForm, rentalRatePerDay: Number(e.target.value) })}
                                        min="1"
                                    />
                                </div>
                                <div>
                                    <label style={styles.formLabel}>Start Date</label>
                                    <input 
                                        type="date" 
                                        className="input-field" 
                                        value={rentalForm.startDate}
                                        onChange={(e) => setRentalForm({ ...rentalForm, startDate: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={styles.formLabel}>Notes</label>
                                <input 
                                    type="text" 
                                    className="input-field" 
                                    placeholder="Storage specifications or comments..."
                                    value={rentalForm.notes}
                                    onChange={(e) => setRentalForm({ ...rentalForm, notes: e.target.value })}
                                />
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", marginTop: "24px", justifyContent: "flex-end" }}>
                            <button className="btn-secondary" onClick={() => setShowRentalModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleCreateRental}>Activate Rental</button>
                        </div>
                    </div>
                </div>
            )}

             {/* VIEW AGREEMENT DETAILS MODAL */}
            {viewingAgreementDetails && (
                <div style={styles.overlay}>
                    <div className="glass-panel animate-fade-in" style={{ ...styles.modal, maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <h3 style={{ margin: 0 }}>Agreement: {viewingAgreementDetails.agreementCode || viewingAgreementDetails.id.slice(0, 8).toUpperCase()}</h3>
                            <button className="btn-secondary" style={{ padding: "4px 10px", fontSize: "12px" }} onClick={() => setViewingAgreementDetails(null)}>Close</button>
                        </div>
                        
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px" }}>
                            <div>
                                <label style={styles.formLabel}>Supplier Company</label>
                                <div style={{ fontSize: "15px", fontWeight: "600", color: "var(--text-primary)" }}>{viewingAgreementDetails.supplierCompanyName || viewingAgreementDetails.supplierName}</div>
                            </div>
                            <div>
                                <label style={styles.formLabel}>Commission Percentage</label>
                                <div style={{ fontSize: "15px", fontWeight: "600", color: "var(--accent-primary)" }}>{viewingAgreementDetails.warehouseCommissionPct}%</div>
                            </div>
                            <div>
                                <label style={styles.formLabel}>Settlement Cycle</label>
                                <div style={{ fontSize: "15px", fontWeight: "600", color: "var(--text-primary)" }}>{viewingAgreementDetails.settlementCycleDays} Days</div>
                            </div>
                            <div>
                                <label style={styles.formLabel}>Validity Period</label>
                                <div style={{ fontSize: "15px", fontWeight: "600", color: "var(--text-primary)" }}>
                                    {viewingAgreementDetails.effectiveFrom} {viewingAgreementDetails.effectiveTo ? `to ${viewingAgreementDetails.effectiveTo}` : "(Open-ended)"}
                                </div>
                            </div>
                            <div style={{ gridColumn: "span 2" }}>
                                <label style={styles.formLabel}>Agreement Notes</label>
                                <div style={{ fontSize: "14px", color: "var(--text-secondary)", background: "rgba(255,255,255,0.02)", padding: "10px", borderRadius: "6px", border: "1px solid var(--glass-border)" }}>
                                    {viewingAgreementDetails.notes || "No notes provided."}
                                </div>
                            </div>
                        </div>

                        <h4 style={{ marginBottom: "12px", fontWeight: "600" }}>Linked Products</h4>
                        <div style={{ ...styles.tableWrapper, padding: 0 }}>
                            {(!viewingAgreementDetails.products || viewingAgreementDetails.products.length === 0) ? (
                                <p style={{ color: "var(--text-secondary)", fontSize: "13px", fontStyle: "italic", textAlign: "center" }}>No products linked.</p>
                            ) : (
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={{ ...styles.th, padding: "8px 12px" }}>Product Name</th>
                                            <th style={{ ...styles.th, padding: "8px 12px" }}>SKU</th>
                                            <th style={{ ...styles.th, padding: "8px 12px" }}>MRP</th>
                                            <th style={{ ...styles.th, padding: "8px 12px" }}>Floor Price</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {viewingAgreementDetails.products.map((p, idx) => (
                                            <tr key={idx} style={styles.tr}>
                                                <td style={{ ...styles.td, padding: "12px" }}>{p.productName || p.name}</td>
                                                <td style={{ ...styles.td, padding: "12px" }}>{p.sku}</td>
                                                <td style={{ ...styles.td, padding: "12px" }}>₹{p.mrp}</td>
                                                <td style={{ ...styles.td, padding: "12px", fontWeight: "600", color: "var(--accent-primary)" }}>₹{p.floorPrice}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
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
    toolbar: { display: "flex", gap: "16px", flexWrap: "wrap", padding: "20px" },

    tableWrapper: { overflowX: "auto", padding: "0 20px 20px 20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },

    idBadge: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px", border: "1px solid var(--glass-border)" },
    statusBadge: { padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", display: "inline-flex" },

    actionBtn: {
        border: "none",
        cursor: "pointer",
        padding: "6px 12px",
        borderRadius: "6px",
        fontSize: "12px",
        fontWeight: "600",
        transition: "all 0.2s"
    },

    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },

    overlay: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(4px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 },
    modal: { padding: "32px", width: "100%" },
    formLabel: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" },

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
    },
    dropdownItemHover: {
        background: "rgba(255,255,255,0.05)"
    }
};
