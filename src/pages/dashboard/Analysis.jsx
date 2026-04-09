import { useEffect, useState } from "react";
import Card from "../../components/ui/Card";
import { getDashboardSummary } from "../../services/dashboardService";


export default function Analysis() {
    const [data, setData] = useState(null);

    useEffect(() => {
        getDashboardSummary()
            .then((res) => setData(res))
            .catch((err) => console.error(err));
    }, []);

    if (!data) return <p>Loading...</p>;

    return (
        <div style={styles.container}>

            {/* KPI */}
            <div style={styles.kpiRow}>
                <KpiCard title="Total Products" value={data.totalProducts} />
                <KpiCard title="Low Stock" value={data.lowStockCount} color="#dc2626" />
                <KpiCard title="Orders" value={data.outboundOrders} />
                <KpiCard title="Warehouses" value={data.totalWarehouses} />
            </div>

            {/* Charts */}
            <div style={styles.gridTwo}>
                <Card title="📊 Inventory Movement">
                    <div style={styles.placeholder}>Chart</div>
                </Card>

                <Card title="📦 Orders Overview">
                    <div style={styles.placeholder}>Chart</div>
                </Card>
            </div>

            {/* Alerts + Top */}
            <div style={styles.gridTwo}>
                <Card title="⚠️ Alerts">
                    <ul style={styles.list}>
                        {data.alerts?.map((a, i) => (
                            <li key={i}>{a.message}</li>
                        ))}
                    </ul>
                </Card>

                <Card title="🔥 Top Products">
                    <ul style={styles.list}>
                        {data.topProducts?.map((p, i) => (
                            <li key={i}>
                                {p.name} ({p.sales} sales)
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>

            {/* Utilization */}
            <div style={styles.utilization_card}>
                <Card title="🏬 Warehouse Utilization">
                    <div style={styles.utilization}>
                        <div style={styles.barBackground}>
                            <div
                                style={{
                                    ...styles.barFill,
                                    width: `${data.utilizationPercentage}%`,
                                }}
                            ></div>
                        </div>
                        <p>Used Space: {data.utilizationPercentage}%</p>
                    </div>
                </Card>
            </div>

        </div>
    );
}
function KpiCard({ title, value, color = "#2563eb" }) {
    return (
        <div style={styles.kpiCard}>
            <p style={styles.kpiTitle}>{title}</p>
            <h3 style={{ ...styles.kpiValue, color }}>{value}</h3>
        </div>
    );
}

const styles = {
    container: {
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        width: "100%",
    },

    kpiRow: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
        gap: "10px",
        // marginRight: "25px",
    },

    kpiCard: {
        background: "#fff",
        padding: "12px",
        borderRadius: "10px",
        boxShadow: "0 3px 8px rgba(0,0,0,0.05)",
    },

    kpiTitle: {
        fontSize: "12px",
        color: "#6b7280",
    },

    kpiValue: {
        marginTop: "5px",
        fontSize: "16px",
    },

    gridTwo: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "12px",
        // marginRight: "25px",
    },

    placeholder: {
        height: "110px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f9fafb",
        borderRadius: "8px",
        fontSize: "12px",
    },

    list: {
        paddingLeft: "16px",
        fontSize: "12px",
    },

    utilization_card: {
        // marginRight: "25px",
    },

    utilization: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
    },

    barBackground: {
        width: "100%",
        height: "6px",
        background: "#e5e7eb",
        borderRadius: "5px",

    },

    barFill: {
        width: "68%",
        height: "100%",
        background: "#2563eb",
        borderRadius: "5px",
    },
};