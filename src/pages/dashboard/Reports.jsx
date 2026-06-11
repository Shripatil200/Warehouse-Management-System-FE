import { useEffect, useState } from "react";
import { 
    BarChart3, TrendingUp, DollarSign, Activity, Calendar, Filter, 
    ArrowUpRight, ArrowDownRight, Award, AlertCircle, ShieldAlert 
} from "lucide-react";
import { 
    getWeeklyProfit, 
    getMonthlyProfit, 
    getYearlyProfit, 
    getTopProductsProfit, 
    getSupplierRevenueReport, 
    getBarcodeAuditsReport 
} from "../../services/reportService";
import Card from "../../components/ui/Card";
import Snackbar from "../../components/Snackbar";

export default function Reports() {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const [activeTab, setActiveTab] = useState("PROFIT");

    // Common filter states
    const [year, setYear] = useState(new Date().getFullYear());
    const [dateRange, setDateRange] = useState({
        from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        to: new Date().toISOString().split('T')[0]
    });

    // Profit report states
    const [profitData, setProfitData] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [profitType, setProfitType] = useState("MONTHLY");
    const [profitLoading, setProfitLoading] = useState(false);

    // Supplier Revenue states
    const [revenueData, setRevenueData] = useState([]);
    const [revenueLoading, setRevenueLoading] = useState(false);

    // Barcode Audits states
    const [audits, setAudits] = useState([]);
    const [auditStatus, setAuditStatus] = useState("");
    const [auditLoading, setAuditLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });

    useEffect(() => {
        if (user.role === "SUPPLIER") return;
        if (activeTab === "PROFIT") {
            loadProfitReport();
            loadTopProducts();
        }
        if (activeTab === "REVENUE") loadRevenueReport();
        if (activeTab === "AUDITS") loadAuditsReport();
    }, [activeTab, year, profitType, dateRange, auditStatus, page]);

    if (user.role === "SUPPLIER") {
        return (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", gap: "16px", textAlign: "center" }}>
                <ShieldAlert size={64} color="var(--error)" className="animate-pulse" />
                <h2 style={{ color: "var(--text-primary)", fontSize: "24px", fontWeight: "700" }}>Access Denied</h2>
                <p style={{ color: "var(--text-secondary)", maxWidth: "400px" }}>Operational reports are restricted to warehouse management. Please view your sales reports in the Catalog tab.</p>
            </div>
        );
    }

    // Report Loaders
    const loadProfitReport = async () => {
        setProfitLoading(true);
        try {
            let res;
            if (profitType === "WEEKLY") {
                res = await getWeeklyProfit(year);
            } else if (profitType === "MONTHLY") {
                res = await getMonthlyProfit(year);
            } else {
                res = await getYearlyProfit();
            }
            setProfitData(res.data || []);
        } catch (err) {
            console.error("Error loading profit reports:", err);
        } finally {
            setProfitLoading(false);
        }
    };

    const loadTopProducts = async () => {
        try {
            const res = await getTopProductsProfit(year, 0); // Full year ranking
            setTopProducts(res.data || []);
        } catch (err) {
            console.error(err);
        }
    };

    const loadRevenueReport = async () => {
        setRevenueLoading(true);
        try {
            const res = await getSupplierRevenueReport(dateRange.from, dateRange.to);
            setRevenueData(res.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setRevenueLoading(false);
        }
    };

    const loadAuditsReport = async () => {
        setAuditLoading(true);
        try {
            const res = await getBarcodeAuditsReport({
                status: auditStatus || undefined,
                page,
                size: 15
            });
            setAudits(res.data?.content || []);
            setTotalPages(res.data?.page?.totalPages !== undefined ? res.data.page.totalPages : (res.data?.totalPages || 1));
        } catch (err) {
            console.error(err);
        } finally {
            setAuditLoading(false);
        }
    };

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Analytics & Reports</h1>
                    <p style={styles.subtitle}>Audit logs, profitability splits, and supplier financial settlements.</p>
                </div>
            </div>

            {/* Tabs */}
            <div style={styles.tabs}>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "PROFIT" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "PROFIT" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "PROFIT" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("PROFIT")}
                >
                    Profit & Yield Splits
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
                    Supplier Revenue & Yields
                </button>
                <button
                    style={{
                        ...styles.tab,
                        background: activeTab === "AUDITS" ? "rgba(59, 130, 246, 0.15)" : "transparent",
                        color: activeTab === "AUDITS" ? "var(--accent-primary)" : "var(--text-secondary)",
                        borderBottom: activeTab === "AUDITS" ? "2px solid var(--accent-primary)" : "2px solid transparent"
                    }}
                    onClick={() => setActiveTab("AUDITS")}
                >
                    Scanning Audit Trails
                </button>
            </div>

            {/* PROFIT TAB */}
            {activeTab === "PROFIT" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                    <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
                        <select 
                            className="input-field" 
                            value={profitType} 
                            onChange={(e) => setProfitType(e.target.value)}
                            style={{ maxWidth: "160px", appearance: "none" }}
                        >
                            <option value="WEEKLY">Weekly Breakdown</option>
                            <option value="MONTHLY">Monthly Breakdown</option>
                            <option value="YEARLY">Yearly Trends</option>
                        </select>

                        {profitType !== "YEARLY" && (
                            <select 
                                className="input-field" 
                                value={year} 
                                onChange={(e) => setYear(Number(e.target.value))}
                                style={{ maxWidth: "120px", appearance: "none" }}
                            >
                                <option value={2026}>2026</option>
                                <option value={2025}>2025</option>
                                <option value={2024}>2024</option>
                            </select>
                        )}
                    </div>

                    <div style={styles.gridTwo}>
                        {/* Profit summary breakdown list */}
                        <Card title={`${profitType} Profit Performance`}>
                            {profitLoading ? (
                                <p style={styles.emptyState}>Loading profit records...</p>
                            ) : profitData.length === 0 ? (
                                <p style={styles.emptyState}>No profit data available for the period.</p>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "10px" }}>
                                    {profitData.map((d, idx) => (
                                        <div key={idx} style={styles.profitRow} className="glass-panel">
                                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                                <Calendar size={18} color="var(--text-secondary)" />
                                                <div>
                                                    <h5 style={{ fontWeight: "600", fontSize: "14px" }}>Period {d.periodLabel || `Block ${idx + 1}`}</h5>
                                                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                                                        Sales: ₹{d.totalSales || 0}
                                                    </span>
                                                </div>
                                            </div>
                                            <div style={{ textAlign: "right" }}>
                                                <div style={{ color: "var(--success)", fontWeight: "700", fontSize: "15px" }}>
                                                    +₹{d.totalProfit || 0}
                                                </div>
                                                <span style={{ fontSize: "11px", color: "var(--text-secondary)", textTransform: "uppercase" }}>
                                                    Own: {d.ownedProfit || 0} | Consign: {d.consignmentProfit || 0}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>

                        {/* Top products by profit */}
                        <Card title="Top Performing Products by Profit">
                            {topProducts.length === 0 ? (
                                <p style={styles.emptyState}>No product profit metrics calculated.</p>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "10px" }}>
                                    {topProducts.slice(0, 8).map((p, idx) => (
                                        <div key={idx} style={styles.rankingRow}>
                                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                                <span style={{
                                                    ...styles.rankCircle,
                                                    background: idx === 0 ? "rgba(245, 158, 11, 0.2)" : idx === 1 ? "rgba(59, 130, 246, 0.2)" : "rgba(255,255,255,0.05)",
                                                    color: idx === 0 ? "#f59e0b" : idx === 1 ? "#3b82f6" : "var(--text-secondary)"
                                                }}>{idx + 1}</span>
                                                <div>
                                                    <h5 style={{ fontWeight: "600", fontSize: "14px" }}>{p.productName || p.productId}</h5>
                                                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>Qty Sold: {p.totalUnitsSold || 0} units</span>
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                                                <span style={{ color: "var(--success)", fontWeight: "bold" }}>₹{p.totalProfit || 0} Profit</span>
                                                <span style={{ fontSize: "11px", color: "var(--accent-primary)" }}>
                                                    Yield Margin: {p.totalRevenue > 0 ? ((p.totalProfit / p.totalRevenue) * 100).toFixed(1) : "0.0"}%
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    </div>
                </div>
            )}

            {/* SUPPLIER REVENUE TAB */}
            {activeTab === "REVENUE" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                    {/* Date filter toolbar */}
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

                    <div className="glass-panel" style={styles.mainCard}>
                        <div style={{ ...styles.tableWrapper, padding: "20px" }}>
                            {revenueLoading ? (
                                <div style={styles.emptyState}>Loading supplier revenues...</div>
                            ) : revenueData.length === 0 ? (
                                <div style={styles.emptyState}>No supplier revenue settlements found for selected date range.</div>
                            ) : (
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.th}>Supplier Company</th>
                                            <th style={styles.th}>Total Spend (₹)</th>
                                            <th style={styles.th}>Commission Earned (₹)</th>
                                            <th style={styles.th}>Bin Rental Revenue (₹)</th>
                                            <th style={styles.th}>Net Position (₹)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {revenueData.map((rev, idx) => (
                                            <tr key={idx} style={styles.tr}>
                                                <td style={{ ...styles.td, fontWeight: "600" }}>{rev.supplierName || rev.supplierId}</td>
                                                <td style={styles.td}>₹{(rev.totalSpentOnSupplier || 0).toLocaleString()}</td>
                                                <td style={{ ...styles.td, color: "var(--success)" }}>₹{(rev.commissionEarned || 0).toLocaleString()}</td>
                                                <td style={{ ...styles.td, color: "var(--accent-primary)" }}>₹{(rev.binRentalEarned || 0).toLocaleString()}</td>
                                                <td style={{ ...styles.td, fontWeight: "bold", color: rev.netPosition >= 0 ? "var(--success)" : "var(--error)" }}>
                                                    ₹{(rev.netPosition || 0).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* AUDITS TAB */}
            {activeTab === "AUDITS" && (
                <div className="glass-panel" style={styles.mainCard}>
                    <div style={styles.toolbar}>
                        <select
                            className="input-field"
                            value={auditStatus}
                            onChange={(e) => {
                                setAuditStatus(e.target.value);
                                setPage(0);
                            }}
                            style={{ maxWidth: "200px", appearance: "none" }}
                        >
                            <option value="">All Scan Results</option>
                            <option value="SUCCESS">SUCCESS</option>
                            <option value="FAILURE">FAILURE</option>
                        </select>
                    </div>

                    <div style={styles.tableWrapper}>
                        {auditLoading ? (
                            <div style={styles.emptyState}>Loading scanning logs...</div>
                        ) : audits.length === 0 ? (
                            <div style={styles.emptyState}>No barcode audit logs found.</div>
                        ) : (
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>Timestamp</th>
                                        <th style={styles.th}>Operator / User ID</th>
                                        <th style={styles.th}>Scanned Payload</th>
                                        <th style={styles.th}>Status</th>
                                        <th style={styles.th}>Audit Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {audits.map((audit, idx) => (
                                        <tr key={idx} style={styles.tr}>
                                            <td style={styles.td}>
                                                <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                                                    {new Date(audit.timestamp).toLocaleString()}
                                                </div>
                                            </td>
                                            <td style={styles.td}>{audit.userId}</td>
                                            <td style={styles.td}><span style={styles.barcodeText}>{audit.scannedValue}</span></td>
                                            <td style={styles.td}>
                                                <span style={{
                                                    ...styles.statusBadge,
                                                    background: audit.status === "SUCCESS" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                                                    color: audit.status === "SUCCESS" ? "#10b981" : "#ef4444"
                                                }}>{audit.status}</span>
                                            </td>
                                            <td style={styles.td}>{audit.errorMessage || "Successful Scan Match"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Pagination */}
                    {!auditLoading && audits.length > 0 && (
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
            )}
        </div>
    );
}

const styles = {
    container: { display: "flex", flexDirection: "column", gap: "24px" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" },
    title: { fontSize: "28px", fontWeight: "700", marginBottom: "4px" },
    subtitle: { color: "var(--text-secondary)", fontSize: "15px" },

    tabs: { display: "flex", overflowX: "auto", borderBottom: "1px solid var(--glass-border)", gap: "8px" },
    tab: { display: "flex", alignItems: "center", gap: "8px", padding: "14px 24px", border: "none", cursor: "pointer", fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", transition: "all 0.2s", borderRadius: "8px 8px 0 0" },

    mainCard: { padding: "0", display: "flex", flexDirection: "column" },
    toolbar: { display: "flex", gap: "16px", flexWrap: "wrap", padding: "20px" },

    gridTwo: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "20px" },

    profitRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 16px",
        background: "rgba(255,255,255,0.02)",
        border: "1px solid var(--glass-border)",
        borderRadius: "8px"
    },

    rankingRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 0",
        borderBottom: "1px solid rgba(255,255,255,0.03)"
    },
    rankCircle: {
        width: "28px",
        height: "28px",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "13px",
        fontWeight: "bold"
    },

    tableWrapper: { overflowX: "auto", padding: "0 20px 20px 20px" },
    table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
    th: { padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--glass-border)" },
    tr: { transition: "background 0.2s", borderBottom: "1px solid rgba(255,255,255,0.05)" },
    td: { padding: "16px", fontSize: "14px", color: "var(--text-primary)" },

    statusBadge: { padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", display: "inline-flex" },
    barcodeText: { background: "rgba(255,255,255,0.05)", padding: "4px 8px", borderRadius: "6px", fontFamily: "monospace", fontSize: "13px" },

    pagination: { display: "flex", justifyContent: "center", alignItems: "center", gap: "16px", padding: "16px", borderTop: "1px solid var(--glass-border)" },
    pageBtn: { padding: "8px 16px", fontSize: "13px" },
    pageInfo: { fontSize: "14px", color: "var(--text-secondary)" },

    emptyState: { padding: "40px", textAlign: "center", color: "var(--text-secondary)", fontStyle: "italic" },
    formLabel: { fontSize: "13px", color: "var(--text-secondary)", marginBottom: "6px", display: "block" }
};
