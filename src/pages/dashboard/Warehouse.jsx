import { useEffect, useState } from "react";
import { Layers } from "lucide-react";
import {
    getWarehouseLayout,
    getBinsByAisle,
    addZone,
    addAisle,
    addBins,
} from "../../services/warehouseService";

import SquareBox from "../../components/ui/SquareBox";
import DynamicForm from "../../components/DynamicForm";
import Card from "../../components/ui/Card";

const ZONE_TYPES = [
    "PICKING",
    "BULK",
    "RECEIVING",
    "SHIPPING",
    "RETURN",
];

export default function Warehouse() {
    const [layout, setLayout] = useState(null);

    const [selectedZone, setSelectedZone] = useState(null);
    const [selectedAisle, setSelectedAisle] = useState(null);
    const [selectedBin, setSelectedBin] = useState(null);
    const [binPage, setBinPage] = useState(0);
    const [totalBinPages, setTotalBinPages] = useState(1);

    const [showModal, setShowModal] = useState(false);
    const [addContext, setAddContext] = useState(null);

    const [inputValue, setInputValue] = useState({});

    const [binForm, setBinForm] = useState({
        quantity: 5,
        suffix: "",
        defaultMaxVolume: 100,
        defaultMaxWeight: 100,
    });

    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user || !user.warehouseId)
        return <p style={{color:'var(--error)'}}>No warehouse assigned. Please contact your admin.</p>;

    const warehouseId = user.warehouseId;

    const naturalSort = (a, b, key) =>
        (a[key] || "").localeCompare(b[key] || "", undefined, {
            numeric: true,
            sensitivity: "base",
        });

    const fetchBinsByAisle = async (aisleId, pageNum = 0) => {
        if (!aisleId) return { content: [], totalPages: 1 };
        try {
            const res = await getBinsByAisle(aisleId, pageNum, 12);
            return {
                content: res.content || [],
                totalPages: res.page?.totalPages !== undefined ? res.page.totalPages : (res.totalPages || 1)
            };
        } catch (err) {
            console.error("Error fetching bins:", err);
            return { content: [], totalPages: 1 };
        }
    };

    const handleBinPageChange = async (newPage) => {
        if (!selectedAisle) return;
        setBinPage(newPage);
        const binsData = await fetchBinsByAisle(selectedAisle.id, newPage);
        setTotalBinPages(binsData.totalPages);
        setSelectedAisle(prev => ({ ...prev, bins: binsData.content }));
        setSelectedBin(binsData.content[0] || null);
    };

    const fetchLayout = async () => {
        const data = await getWarehouseLayout(warehouseId);
        setLayout(data);

        const zonesSorted = [...(data.zones || [])].sort((a, b) => naturalSort(a, b, "name"));
        if (!zonesSorted.length) return;

        const prevZoneId = selectedZone?.id;
        const prevAisleId = selectedAisle?.id;
        const prevBinId = selectedBin?.id;

        const zone = zonesSorted.find((z) => z.id === prevZoneId) || zonesSorted[0];
        setSelectedZone(zone);

        const aislesSorted = [...(zone.aisles || [])].sort((a, b) => naturalSort(a, b, "code"));
        const aisle = aislesSorted.find((a) => a.id === prevAisleId) || aislesSorted[0] || null;

        if (aisle) {
            setBinPage(0);
            const binsData = await fetchBinsByAisle(aisle.id, 0);
            setTotalBinPages(binsData.totalPages);
            setSelectedAisle({ ...aisle, bins: binsData.content });
            const selected = binsData.content.find((b) => b.id === prevBinId) || binsData.content[0] || null;
            setSelectedBin(selected);
        } else {
            setSelectedAisle(null);
            setSelectedBin(null);
            setBinPage(0);
            setTotalBinPages(1);
        }
    };

    useEffect(() => {
        fetchLayout();
    }, []);

    if (!layout)
        return (
            <div style={{display:'flex', justifyContent:'center', marginTop:'40px', color:'var(--text-secondary)'}}>
                <div style={styles.spinner}></div>
            </div>
        );

    const zones = [...(layout.zones || [])].sort((a, b) => naturalSort(a, b, "name"));
    const aisles = [...(selectedZone?.aisles || [])].sort((a, b) => naturalSort(a, b, "code"));
    const bins = [...(selectedAisle?.bins || [])].sort((a, b) => naturalSort(a, b, "binCode"));

    const getFormConfig = () => {
        if (addContext === "zone") {
            return {
                title: "Create Zone",
                fields: [
                    {
                        label: "Zone Name",
                        type: "text",
                        value: inputValue.name || "",
                        onChange: (v) => setInputValue({ ...inputValue, name: v }),
                    },
                    {
                        label: "Zone Type",
                        type: "select",
                        value: inputValue.zoneType || "PICKING",
                        options: ZONE_TYPES,
                        onChange: (v) => setInputValue({ ...inputValue, zoneType: v }),
                    },
                ],
            };
        }

        if (addContext === "aisle") {
            return {
                title: "Create Aisle",
                fields: [
                    {
                        label: "Aisle Code",
                        type: "text",
                        value: typeof inputValue === 'string' ? inputValue : "",
                        onChange: (v) => setInputValue(v.toUpperCase()),
                    },
                ],
            };
        }

        return {
            title: "Generate Bins",
            fields: [
                {
                    label: "Prefix",
                    type: "display",
                    value: `BIN-${selectedAisle?.code}`,
                },
                {
                    label: "Suffix",
                    type: "text",
                    value: binForm.suffix,
                    onChange: (v) => setBinForm({ ...binForm, suffix: v }),
                },
                {
                    label: "Quantity",
                    type: "number",
                    value: binForm.quantity,
                    min: 1,
                    max: 100,
                    onChange: (v) => setBinForm({ ...binForm, quantity: Number(v) }),
                },
                {
                    label: "Max Volume (cm³)",
                    type: "number",
                    value: binForm.defaultMaxVolume,
                    onChange: (v) => setBinForm({ ...binForm, defaultMaxVolume: Number(v) }),
                },
                {
                    label: "Max Weight (kg)",
                    type: "number",
                    value: binForm.defaultMaxWeight,
                    onChange: (v) => setBinForm({ ...binForm, defaultMaxWeight: Number(v) }),
                },
            ],
        };
    };

    const handleAdd = async () => {
        try {
            if (addContext === "zone") {
                await addZone({
                    name: inputValue.name,
                    zoneType: inputValue.zoneType || "PICKING",
                    warehouseId,
                });
            } else if (addContext === "aisle") {
                await addAisle({
                    code: inputValue,
                    zoneId: selectedZone.id,
                    warehouseId,
                });
            } else {
                const prefix = `BIN-${selectedAisle.code}${binForm.suffix ? "-" + binForm.suffix : ""}`;
                const payload = {
                    warehouseId,
                    zoneId: selectedZone.id,
                    aisleId: selectedAisle.id,
                    quantity: Number(binForm.quantity),
                    prefix,
                    defaultMaxVolume: Number(binForm.defaultMaxVolume),
                    defaultMaxWeight: Number(binForm.defaultMaxWeight),
                };
                await addBins(payload);
                setBinForm({
                    quantity: 5,
                    suffix: "",
                    defaultMaxVolume: 100,
                    defaultMaxWeight: 100,
                });
            }

            await fetchLayout();
            setShowModal(false);
            setAddContext(null);
            setInputValue({});

        } catch (err) {
            console.error(err);
            alert("Error creating resource.");
        }
    };

    return (
        <div className="animate-fade-in" style={styles.container}>
            <div style={styles.header}>
                <h1 style={styles.title}>Topology Editor</h1>
                <p style={styles.subtitle}>Visually manage your warehouse zones, aisles, and bins.</p>
            </div>

            <div style={styles.main}>
                <Column title="1. Zones" icon={<Layers size={18} />}>
                    {zones.map((z) => (
                        <SquareBox
                            key={z.id}
                            name={`${z.name}`}
                            isSelected={selectedZone?.id === z.id}
                            filledSpace={z.totalCapacity > 0 ? Math.round((z.currentOccupancy / z.totalCapacity) * 100) : 0}
                            onClick={async () => {
                                setSelectedZone(z);
                                const firstAisle = [...(z.aisles || [])].sort((a, b) => naturalSort(a, b, "code"))[0];
                                if (firstAisle) {
                                    setBinPage(0);
                                    const binsData = await fetchBinsByAisle(firstAisle.id, 0);
                                    setTotalBinPages(binsData.totalPages);
                                    setSelectedAisle({ ...firstAisle, bins: binsData.content });
                                    setSelectedBin(binsData.content[0] || null);
                                } else {
                                    setSelectedAisle(null);
                                    setSelectedBin(null);
                                    setBinPage(0);
                                    setTotalBinPages(1);
                                }
                            }}
                        />
                    ))}
                    <SquareBox isAdd onClick={() => {
                        setAddContext("zone");
                        setInputValue({ name: "", zoneType: "PICKING" });
                        setShowModal(true);
                    }} />
                </Column>

                <Column title="2. Aisles" icon={<Layers size={18} />}>
                    {aisles.map((a) => (
                        <SquareBox
                            key={a.id}
                            name={`${a.code}`}
                            isSelected={selectedAisle?.id === a.id}
                            filledSpace={a.totalCapacity > 0 ? Math.round((a.currentOccupancy / a.totalCapacity) * 100) : 0}
                            onClick={async () => {
                                setBinPage(0);
                                const binsData = await fetchBinsByAisle(a.id, 0);
                                setTotalBinPages(binsData.totalPages);
                                setSelectedAisle({ ...a, bins: binsData.content });
                                setSelectedBin(binsData.content[0] || null);
                            }}
                        />
                    ))}
                    {selectedZone && (
                        <SquareBox isAdd onClick={() => {
                            setAddContext("aisle");
                            setInputValue("");
                            setShowModal(true);
                        }} />
                    )}
                </Column>

                <Column 
                    title="3. Bins" 
                    icon={<Layers size={18} />}
                    footer={selectedAisle && totalBinPages > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} disabled={binPage === 0} onClick={() => handleBinPageChange(binPage - 1)}>Prev</button>
                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Page {binPage + 1} of {totalBinPages}</span>
                            <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} disabled={binPage + 1 >= totalBinPages} onClick={() => handleBinPageChange(binPage + 1)}>Next</button>
                        </div>
                    )}
                >
                    {bins.map((b) => (
                        <SquareBox
                            key={b.id}
                            name={b.binCode}
                            isSelected={selectedBin?.id === b.id}
                            filledSpace={b.fillPercentage || 0}
                            onClick={() => setSelectedBin(b)}
                        />
                    ))}
                    {selectedAisle && (
                        <SquareBox isAdd onClick={() => {
                            setAddContext("bin");
                            setShowModal(true);
                        }} />
                    )}
                </Column>
            </div>

            {showModal && (
                <div style={styles.modalOverlay}>
                    <div className="glass-panel animate-fade-in" style={styles.modal}>
                        <DynamicForm
                            config={getFormConfig()}
                            onSubmit={handleAdd}
                            onCancel={() => setShowModal(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

function Column({ title, children, footer, icon }) {
    return (
        <div className="glass-panel" style={styles.column}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={styles.columnHeader}>
                    <div style={styles.iconWrapper}>{icon}</div>
                    <h3 style={styles.columnTitle}>{title}</h3>
                </div>
                <div style={styles.grid}>{children}</div>
            </div>
            {footer && <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>{footer}</div>}
        </div>
    );
}

const styles = {
    container: { display: "flex", flexDirection: "column", gap: "24px" },
    header: { marginBottom: "8px" },
    title: { fontSize: "28px", fontWeight: "700", marginBottom: "4px" },
    subtitle: { color: "var(--text-secondary)", fontSize: "15px" },
    main: { display: "flex", flexWrap: "wrap", gap: "20px" },
    column: {
        flex: "1 1 300px",
        padding: "24px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
    },
    columnHeader: { display: "flex", alignItems: "center", gap: "12px" },
    iconWrapper: {
        width: "32px",
        height: "32px",
        borderRadius: "8px",
        background: "rgba(59, 130, 246, 0.1)",
        color: "var(--accent-primary)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    },
    columnTitle: { fontSize: "18px", fontWeight: "600" },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(90px,1fr))",
        gap: "12px",
    },
    modalOverlay: {
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(4px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 2000,
    },
    modal: {
        padding: "32px",
        width: "100%",
        maxWidth: "400px",
    },
    spinner: {
        width: "40px",
        height: "40px",
        border: "3px solid rgba(59, 130, 246, 0.2)",
        borderTopColor: "var(--accent-primary)",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
    }
};