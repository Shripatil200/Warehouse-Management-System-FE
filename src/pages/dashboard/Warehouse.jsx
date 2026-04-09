import { useEffect, useState } from "react";
import {
    getWarehouseLayout,
    addZone,
    addAisle,
    addBins,
} from "../../services/warehouseService";

import SquareBox from "../../components/ui/SquareBox";

export default function Warehouse() {
    const [layout, setLayout] = useState(null);

    const [selectedZone, setSelectedZone] = useState(null);
    const [selectedAisle, setSelectedAisle] = useState(null);
    const [selectedBin, setSelectedBin] = useState(null);

    const [showModal, setShowModal] = useState(false);
    const [addContext, setAddContext] = useState(null);

    const [inputValue, setInputValue] = useState("");

    const [binForm, setBinForm] = useState({
        quantity: 5,
        suffix: "",
        defaultCapacity: 100,
    });

    const isMobile = window.innerWidth < 768;

    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user || !user.warehouseId) return <p>No warehouse assigned</p>;

    const warehouseId = user.warehouseId;

    const getFilledPercent = (c, o) =>
        !c ? 0 : Math.round((o / c) * 100);

    const naturalSort = (a, b, key) =>
        (a[key] || "").localeCompare(b[key] || "", undefined, {
            numeric: true,
            sensitivity: "base",
        });

    const fetchLayout = async () => {
        const data = await getWarehouseLayout(warehouseId);
        setLayout(data);

        const zonesSorted = [...(data.zones || [])].sort((a, b) =>
            naturalSort(a, b, "name")
        );

        if (!zonesSorted.length) return;

        const zone = zonesSorted[0];
        setSelectedZone(zone);

        const aislesSorted = [...(zone.aisles || [])].sort((a, b) =>
            naturalSort(a, b, "code")
        );

        const aisle = aislesSorted[0] || null;
        setSelectedAisle(aisle);

        const binsSorted = [...(aisle?.bins || [])].sort((a, b) =>
            naturalSort(a, b, "binCode")
        );

        const bin = binsSorted[0] || null;
        setSelectedBin(bin);
    };

    useEffect(() => {
        fetchLayout();
    }, []);

    if (!layout) return <div style={styles.loading}>Loading...</div>;

    const zones = [...(layout.zones || [])].sort((a, b) =>
        naturalSort(a, b, "name")
    );

    const aisles = [...(selectedZone?.aisles || [])].sort((a, b) =>
        naturalSort(a, b, "code")
    );

    const bins = [...(selectedAisle?.bins || [])].sort((a, b) =>
        naturalSort(a, b, "binCode")
    );

    const handleAdd = async () => {
        try {
            if (addContext === "zone") {
                await addZone({ name: inputValue, warehouseId });
            } else if (addContext === "aisle") {
                await addAisle({
                    code: inputValue,
                    zoneId: selectedZone.id,
                    warehouseId,
                });
            } else {
                const prefix = `BIN-${selectedAisle.code}${binForm.suffix ? "-" + binForm.suffix : ""}`;

                await addBins({
                    warehouseId,
                    zoneId: selectedZone.id,
                    aisleId: selectedAisle.id,
                    quantity: binForm.quantity,
                    prefix,
                    defaultCapacity: binForm.defaultCapacity,
                });

                setBinForm({
                    quantity: 5,
                    suffix: "",
                    defaultCapacity: 100,
                });
            }

            await fetchLayout();

            setShowModal(false);
            setAddContext(null);
            setInputValue("");

        } catch {
            alert("Error");
        }
    };

    const getFormConfig = () => {
        if (addContext === "zone") {
            return {
                title: "Add Zone",
                fields: [
                    {
                        label: "Zone Name",
                        type: "text",
                        value: inputValue,
                        onChange: setInputValue,
                    },
                ],
            };
        }

        if (addContext === "aisle") {
            return {
                title: "Add Aisle",
                fields: [
                    {
                        label: "Aisle Code",
                        type: "text",
                        value: inputValue,
                        onChange: (v) =>
                            setInputValue(v.toUpperCase()),
                    },
                ],
            };
        }

        return {
            title: "Add Bins",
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
                    onChange: (v) =>
                        setBinForm({ ...binForm, suffix: v }),
                },
                {
                    label: "Quantity",
                    type: "number",
                    value: binForm.quantity,
                    onChange: (v) =>
                        setBinForm({
                            ...binForm,
                            quantity: Math.max(1, Number(v)),
                        }),
                },
                {
                    label: "Capacity",
                    type: "number",
                    value: binForm.defaultCapacity,
                    onChange: (v) =>
                        setBinForm({
                            ...binForm,
                            defaultCapacity: Math.max(1, Number(v)),
                        }),
                },
            ],
        };
    };

    const formConfig = getFormConfig();
    const selectedItem = selectedBin || selectedAisle || selectedZone;

    return (
        <div style={styles.container}>
            <div style={styles.main}>

                {/* ZONES */}
                <Column title="Zones">
                    {zones.map((z) => (
                        <SquareBox
                            key={z.id}
                            name={`${z.name} (${(z.aisles || []).length})`}
                            filledSpace={getFilledPercent(
                                z.totalCapacity,
                                z.currentOccupancy
                            )}
                            isSelected={selectedZone?.id === z.id}
                            onClick={() => {
                                setSelectedZone(z);

                                const firstAisle =
                                    [...(z.aisles || [])].sort((a, b) =>
                                        naturalSort(a, b, "code")
                                    )[0] || null;

                                setSelectedAisle(firstAisle);

                                const firstBin =
                                    [...(firstAisle?.bins || [])].sort(
                                        (a, b) =>
                                            naturalSort(
                                                a,
                                                b,
                                                "binCode"
                                            )
                                    )[0] || null;

                                setSelectedBin(firstBin);
                            }}
                        />
                    ))}

                    <SquareBox
                        isAdd
                        onClick={() => {
                            setAddContext("zone");
                            setShowModal(true);
                        }}
                    />
                </Column>

                {/* AISLES */}
                <Column title="Aisles">
                    {aisles.map((a) => (
                        <SquareBox
                            key={a.id}
                            name={`${a.code} (${(a.bins || []).length})`}
                            filledSpace={getFilledPercent(
                                a.totalCapacity,
                                a.currentOccupancy
                            )}
                            isSelected={selectedAisle?.id === a.id}
                            onClick={() => {
                                setSelectedAisle(a);

                                const firstBin =
                                    [...(a.bins || [])].sort((x, y) =>
                                        naturalSort(
                                            x,
                                            y,
                                            "binCode"
                                        )
                                    )[0] || null;

                                setSelectedBin(firstBin);
                            }}
                        />
                    ))}

                    {selectedZone && (
                        <SquareBox
                            isAdd
                            onClick={() => {
                                setAddContext("aisle");
                                setShowModal(true);
                            }}
                        />
                    )}
                </Column>

                {/* BINS */}
                <Column title="Bins">
                    {bins.map((b) => (
                        <SquareBox
                            key={b.id}
                            name={b.binCode}
                            filledSpace={getFilledPercent(
                                b.capacity,
                                b.currentOccupancy
                            )}
                            isSelected={selectedBin?.id === b.id}
                            onClick={() => setSelectedBin(b)}
                        />
                    ))}

                    {selectedAisle && (
                        <SquareBox
                            isAdd
                            onClick={() => {
                                setAddContext("bin");
                                setShowModal(true);
                            }}
                        />
                    )}
                </Column>

            </div>

            {selectedItem && (
                <div
                    style={{
                        ...styles.sidebar,
                        flexDirection: isMobile
                            ? "row"
                            : "column",
                        bottom: isMobile ? "10px" : "auto",
                        top: isMobile ? "auto" : "50%",
                        transform: isMobile
                            ? "none"
                            : "translateY(-50%)",
                        right: "10px",
                    }}
                >
                    <button style={styles.iconBtn}>✏️</button>
                    <button style={styles.iconBtn}>🗑</button>
                    <button style={styles.iconBtn}>🔁</button>
                </div>
            )}

            {showModal && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modal}>
                        <DynamicForm
                            config={formConfig}
                            onSubmit={handleAdd}
                        />
                        <button
                            style={styles.cancelBtn}
                            onClick={() => setShowModal(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

/* COMPONENTS SAME AS BEFORE */
function Column({ title, children }) {
    return (
        <div style={styles.column}>
            <h3>{title}</h3>
            <div style={styles.grid}>{children}</div>
        </div>
    );
}

function DynamicForm({ config, onSubmit }) {
    return (
        <>
            <h3>{config.title}</h3>
            {config.fields.map((f, i) => (
                <div key={i} style={styles.field}>
                    <label>{f.label}</label>
                    {f.type === "display" ? (
                        <div style={styles.display}>{f.value}</div>
                    ) : (
                        <input
                            type={f.type}
                            value={f.value}
                            onChange={(e) =>
                                f.onChange(e.target.value)
                            }
                            style={styles.input}
                        />
                    )}
                </div>
            ))}
            <button style={styles.primaryBtn} onClick={onSubmit}>
                Create
            </button>
        </>
    );
}

/* STYLES (UNCHANGED) */
const styles = {
    container: { padding: "12px" },
    main: { display: "flex", flexWrap: "wrap", gap: "14px" },
    column: {
        flex: "1 1 300px",
        background: "#fff",
        padding: "12px",
        borderRadius: "12px",
        boxShadow: "0 2px 6px rgba(0,0,0,0.05)"
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(90px,1fr))",
        gap: "10px"
    },
    sidebar: {
        position: "fixed",
        padding: "10px",
        borderRadius: "12px",
        background: "#fff",
        display: "flex",
        gap: "10px",
        alignItems: "center",
        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
        zIndex: 1000
    },
    iconBtn: {
        width: "36px",
        height: "36px",
        borderRadius: "8px",
        border: "none",
        background: "#f3f4f6",
        cursor: "pointer"
    },
    modalOverlay: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.3)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center"
    },
    modal: {
        background: "#fff",
        padding: "20px",
        borderRadius: "12px",
        width: "300px",
        display: "flex",
        flexDirection: "column",
        gap: "12px"
    },
    field: { display: "flex", flexDirection: "column", gap: "4px" },
    input: { padding: "8px", borderRadius: "8px", border: "1px solid #ddd" },
    display: { fontWeight: "bold" },
    primaryBtn: {
        background: "#2563eb",
        color: "#fff",
        padding: "10px",
        border: "none",
        borderRadius: "8px"
    },
    cancelBtn: {
        background: "#e5e7eb",
        padding: "8px",
        border: "none",
        borderRadius: "8px"
    },
    loading: { padding: "20px", textAlign: "center" }
};