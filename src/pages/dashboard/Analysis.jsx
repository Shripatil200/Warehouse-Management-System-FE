import { useEffect, useState } from "react";
import { Package, AlertTriangle, TrendingUp, Users, Activity } from "lucide-react";
import Card from "../../components/ui/Card";
import { getDashboardSummary } from "../../services/dashboardService";

export default function Analysis() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getDashboardSummary()
            .then((res) => {
                setData(res);
                setLoading(false);
            })
            .catch((err) => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p>Loading analytics...</p>
            </div>
        );
    }

    if (!data) return <p style={{color: 'var(--error)'}}>Failed to load dashboard data.</p>;

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <h1 style={styles.title}>Overview</h1>
                <p style={styles.subtitle}>Real-time metrics for your warehouse operations.</p>
            </div>

            {/* KPI ROW */}
            <div style={styles.kpiRow}>
                <KpiCard 
                    title="Total Products" 
                    value={data.totalProducts} 
                    icon={<Package size={24} color="#3b82f6" />}
                    trend="+12% from last month"
                />

                <KpiCard
                    title="Low Stock"
                    value={data.lowStockCount}
                    icon={<AlertTriangle size={24} color="#f59e0b" />}
                    color="#f59e0b"
                    trend="Needs attention"
                />

                <KpiCard
                    title="Active Orders"
                    value={data.outboundOrders}
                    icon={<TrendingUp size={24} color="#10b981" />}
                    color="#10b981"
                    trend="Processing"
                />

                <UserStatusCard stats={data.userStatusCounts} />
            </div>

            {/* Charts & Storage */}
            <div style={styles.gridTwo}>
                <Card title="Warehouse Utilization">
                    <div style={styles.utilizationContainer}>
                        <div style={styles.utilizationHeader}>
                            <span style={styles.utilValue}>{data.utilizationPercentage}%</span>
                            <span style={styles.utilLabel}>Capacity Used</span>
                        </div>
                        <div style={styles.barBackground}>
                            <div
                                style={{
                                    ...styles.barFill,
                                    width: `${Math.min(data.utilizationPercentage, 100)}%`,
                                    background: data.utilizationPercentage > 85 ? 'var(--error)' : 'var(--accent-gradient)'
                                }}
                            />
                        </div>
                        <p style={styles.utilDesc}>
                            Optimal usage is between 60% and 85%. You are currently {data.utilizationPercentage > 85 ? 'over capacity' : 'within limits'}.
                        </p>
                    </div>
                </Card>

                <Card title="Recent Activity">
                    <div style={styles.activityList}>
                        <div style={styles.activityItem}>
                            <div style={styles.activityIcon}><Activity size={16} /></div>
                            <div>
                                <p style={styles.activityText}>New inbound shipment received</p>
                                <span style={styles.activityTime}>2 hours ago</span>
                            </div>
                        </div>
                        <div style={styles.activityItem}>
                            <div style={{...styles.activityIcon, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444'}}><AlertTriangle size={16} /></div>
                            <div>
                                <p style={styles.activityText}>SKU-492 is running low</p>
                                <span style={styles.activityTime}>5 hours ago</span>
                            </div>
                        </div>
                        <div style={styles.activityItem}>
                            <div style={{...styles.activityIcon, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981'}}><TrendingUp size={16} /></div>
                            <div>
                                <p style={styles.activityText}>Order #8892 dispatched</p>
                                <span style={styles.activityTime}>1 day ago</span>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Alerts + Top */}
            <div style={styles.gridTwo}>
                <Card title="Critical Alerts">
                    {data.alerts?.length > 0 ? (
                        <ul style={styles.list}>
                            {data.alerts.map((a, i) => (
                                <li key={i} style={styles.listItem}>
                                    <span style={styles.bulletAlert}></span>
                                    {a.message}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div style={styles.emptyState}>No critical alerts at this time.</div>
                    )}
                </Card>

                <Card title="Top Performing Products">
                    {data.topProducts?.length > 0 ? (
                        <ul style={styles.list}>
                            {data.topProducts.map((p, i) => (
                                <li key={i} style={styles.listItemTop}>
                                    <span>{p.name}</span>
                                    <span style={styles.salesBadge}>{p.sales} sales</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div style={styles.emptyState}>Not enough data to display top products.</div>
                    )}
                </Card>
            </div>
        </div>
    );
}

function KpiCard({ title, value, icon, color = "var(--text-primary)", trend }) {
    return (
        <div className="glass-panel" style={styles.kpiCard}>
            <div style={styles.kpiHeader}>
                <p style={styles.kpiTitle}>{title}</p>
                <div style={styles.kpiIcon}>{icon}</div>
            </div>
            <h3 style={{ ...styles.kpiValue, color }}>{value}</h3>
            {trend && <p style={styles.kpiTrend}>{trend}</p>}
        </div>
    );
}

function UserStatusCard({ stats = {} }) {
    return (
        <div className="glass-panel" style={styles.kpiCard}>
            <div style={styles.kpiHeader}>
                <p style={styles.kpiTitle}>Team Members</p>
                <div style={styles.kpiIcon}><Users size={24} color="#8b5cf6" /></div>
            </div>
            
            <div style={styles.userStats}>
                <div style={styles.statRow}>
                    <span style={styles.statDotActive}></span> Active
                    <span style={styles.statNum}>{stats?.active || 0}</span>
                </div>
                <div style={styles.statRow}>
                    <span style={styles.statDotPending}></span> Pending
                    <span style={styles.statNum}>{stats?.pending || 0}</span>
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: {
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        width: "100%",
        paddingBottom: "40px",
    },

    header: {
        marginBottom: "8px",
    },
    
    title: {
        fontSize: "28px",
        fontWeight: "700",
        marginBottom: "4px",
    },
    
    subtitle: {
        color: "var(--text-secondary)",
        fontSize: "15px",
    },

    kpiRow: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
        gap: "20px",
    },

    kpiCard: {
        padding: "20px",
        display: "flex",
        flexDirection: "column",
    },

    kpiHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: "12px",
    },

    kpiTitle: {
        fontSize: "14px",
        color: "var(--text-secondary)",
        fontWeight: "600",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
    },

    kpiIcon: {
        background: "rgba(255,255,255,0.05)",
        padding: "8px",
        borderRadius: "10px",
    },

    kpiValue: {
        fontSize: "32px",
        fontWeight: "800",
        margin: "0 0 8px 0",
        letterSpacing: "-1px",
    },

    kpiTrend: {
        fontSize: "13px",
        color: "var(--text-secondary)",
    },

    userStats: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        marginTop: "auto",
    },

    statRow: {
        display: "flex",
        alignItems: "center",
        fontSize: "14px",
        color: "var(--text-secondary)",
    },

    statDotActive: {
        width: "8px",
        height: "8px",
        borderRadius: "50%",
        background: "#10b981",
        marginRight: "8px",
    },

    statDotPending: {
        width: "8px",
        height: "8px",
        borderRadius: "50%",
        background: "#f59e0b",
        marginRight: "8px",
    },

    statNum: {
        marginLeft: "auto",
        fontWeight: "600",
        color: "var(--text-primary)",
    },

    gridTwo: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
        gap: "20px",
    },

    utilizationContainer: {
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        marginTop: "16px",
    },

    utilizationHeader: {
        display: "flex",
        alignItems: "baseline",
        gap: "8px",
    },

    utilValue: {
        fontSize: "42px",
        fontWeight: "800",
        color: "var(--accent-primary)",
        letterSpacing: "-1px",
    },

    utilLabel: {
        color: "var(--text-secondary)",
        fontWeight: "500",
    },

    barBackground: {
        width: "100%",
        height: "12px",
        background: "var(--bg-primary)",
        borderRadius: "6px",
        overflow: "hidden",
        boxShadow: "inset 0 2px 4px rgba(0,0,0,0.2)",
    },

    barFill: {
        height: "100%",
        borderRadius: "6px",
        transition: "width 1s cubic-bezier(0.4, 0, 0.2, 1)",
    },

    utilDesc: {
        fontSize: "13px",
        color: "var(--text-secondary)",
        lineHeight: "1.5",
    },

    activityList: {
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        marginTop: "8px",
    },

    activityItem: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "12px",
        background: "rgba(255,255,255,0.03)",
        borderRadius: "8px",
        border: "1px solid var(--glass-border)",
    },

    activityIcon: {
        width: "36px",
        height: "36px",
        borderRadius: "50%",
        background: "rgba(59, 130, 246, 0.1)",
        color: "#3b82f6",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },

    activityText: {
        fontSize: "14px",
        fontWeight: "500",
        margin: "0 0 4px 0",
    },

    activityTime: {
        fontSize: "12px",
        color: "var(--text-secondary)",
    },

    list: {
        padding: 0,
        margin: "8px 0 0 0",
        listStyle: "none",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
    },

    listItem: {
        fontSize: "14px",
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        lineHeight: "1.5",
    },

    bulletAlert: {
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: "var(--error)",
        marginTop: "8px",
        flexShrink: 0,
    },

    listItemTop: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px",
        background: "rgba(255,255,255,0.03)",
        borderRadius: "8px",
        border: "1px solid var(--glass-border)",
        fontSize: "14px",
        fontWeight: "500",
    },

    salesBadge: {
        background: "var(--accent-gradient)",
        color: "#fff",
        padding: "4px 10px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "600",
    },

    emptyState: {
        color: "var(--text-secondary)",
        fontSize: "14px",
        fontStyle: "italic",
        padding: "20px 0",
    },

    loadingContainer: {
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        color: "var(--text-secondary)",
        gap: "16px",
    },

    spinner: {
        width: "40px",
        height: "40px",
        border: "3px solid rgba(59, 130, 246, 0.2)",
        borderTopColor: "#3b82f6",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
    }
};

// Add keyframes for spinner programmatically
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
}