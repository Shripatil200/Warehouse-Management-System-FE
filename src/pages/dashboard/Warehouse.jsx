import { useEffect, useState } from "react";
import {
    getWarehouseLayout,
    addZone,
    addAisle,
    addBins,
} from "../../services/warehouseService";

import SquareBox from "../../components/ui/SquareBox";
import DynamicForm from "../../components/DynamicForm";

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

    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user || !user.warehouseId)
        return <p>No warehouse assigned</p>;

    const warehouseId = user.warehouseId;

    /* ---------------- HELPERS ---------------- */

    const naturalSort = (a, b, key) =>
        (a[key] || "").localeCompare(b[key] || "", undefined, {
            numeric: true,
            sensitivity: "base",
        });

    const getFilledPercent = (c, o) =>
        !c ? 0 : Math.round((o / c) * 100);

    /* ---------------- FETCH ---------------- */

    const fetchLayout = async () => {
        const data = await getWarehouseLayout(warehouseId);
        setLayout(data);

        const zonesSorted = [...(data.zones || [])].sort((a, b) =>
            naturalSort(a, b, "name")
        );

        if (!zonesSorted.length) return;

        const prevZoneId = selectedZone?.id;
        const prevAisleId = selectedAisle?.id;
        const prevBinId = selectedBin?.id;

        const zone =
            zonesSorted.find((z) => z.id === prevZoneId) ||
            zonesSorted[0];

        setSelectedZone(zone);

        const aislesSorted = [...(zone.aisles || [])].sort((a, b) =>
            naturalSort(a, b, "code")
        );

        const aisle =
            aislesSorted.find((a) => a.id === prevAisleId) ||
            aislesSorted[0] ||
            null;

        setSelectedAisle(aisle);

        const binsSorted = [...(aisle?.bins || [])].sort((a, b) =>
            naturalSort(a, b, "binCode")
        );

        const bin =
            binsSorted.find((b) => b.id === prevBinId) ||
            binsSorted[0] ||
            null;

        setSelectedBin(bin);
    };

    useEffect(() => {
        fetchLayout();
    }, []);

    if (!layout)
        return <div style={styles.loading}>Loading...</div>;

    /* ---------------- DATA ---------------- */

    const zones = [...(layout.zones || [])].sort((a, b) =>
        naturalSort(a, b, "name")
    );

    const aisles = [...(selectedZone?.aisles || [])].sort((a, b) =>
        naturalSort(a, b, "code")
    );

    const bins = [...(selectedAisle?.bins || [])].sort((a, b) =>
        naturalSort(a, b, "binCode")
    );

    /* ---------------- VALIDATION ---------------- */

    const validateBinPayload = (p) => {
        if (!p.warehouseId) return "Warehouse ID missing";
        if (!p.zoneId) return "Zone ID missing";
        if (!p.aisleId) return "Aisle ID missing";

        if (!p.prefix || p.prefix.trim() === "")
            return "Prefix required";

        if (typeof p.quantity !== "number" || isNaN(p.quantity))
            return "Quantity must be a number";

        if (p.quantity < 1 || p.quantity > 100)
            return "Quantity must be between 1 and 100";

        if (
            typeof p.defaultCapacity !== "number" ||
            isNaN(p.defaultCapacity)
        )
            return "Capacity must be a number";

        if (p.defaultCapacity < 1)
            return "Capacity must be at least 1";

        return null;
    };

    /* ---------------- ACTIONS ---------------- */

    const handleAdd = async () => {
        try {
            if (addContext === "zone") {
                if (!inputValue.trim()) {
                    alert("Zone name required");
                    return;
                }

                await addZone({ name: inputValue, warehouseId });

            } else if (addContext === "aisle") {
                if (!inputValue.trim()) {
                    alert("Aisle code required");
                    return;
                }

                if (!selectedZone?.id) {
                    alert("Select a zone first");
                    return;
                }

                await addAisle({
                    code: inputValue,
                    zoneId: selectedZone.id,
                    warehouseId,
                });

            } else {
                if (!selectedZone?.id || !selectedAisle?.id) {
                    alert("Invalid zone or aisle");
                    return;
                }

                const prefix = `BIN-${selectedAisle.code}${binForm.suffix ? "-" + binForm.suffix : ""}`;

                const payload = {
                    warehouseId,
                    zoneId: selectedZone.id,
                    aisleId: selectedAisle.id,
                    quantity: Number(binForm.quantity),
                    prefix,
                    defaultCapacity: Number(binForm.defaultCapacity),
                };

                console.log("BIN REQUEST:", payload);

                const error = validateBinPayload(payload);
                if (error) {
                    alert(error);
                    return;
                }

                await addBins(payload);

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

        } catch (err) {
            console.error("Error:", err);
            alert("Error");
        }
    };

    /* ---------------- FORM CONFIG ---------------- */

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
                    min: 1,
                    max: 100,
                    onChange: (v) => {
                        let num = Number(v);
                        if (isNaN(num)) num = "";
                        else {
                            if (num < 1) num = 1;
                            if (num > 100) num = 100;
                        }

                        setBinForm({
                            ...binForm,
                            quantity: num,
                        });
                    },
                },
                {
                    label: "Capacity",
                    type: "number",
                    value: binForm.defaultCapacity,
                    min: 1,
                    onChange: (v) => {
                        let num = Number(v);
                        if (isNaN(num)) num = "";
                        else if (num < 1) num = 1;

                        setBinForm({
                            ...binForm,
                            defaultCapacity: num,
                        });
                    },
                },
            ],
        };
    };

    const formConfig = getFormConfig();

    /* ---------------- UI ---------------- */

    return (
        <div style={styles.container}>
            <div style={styles.main}>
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
                                            naturalSort(a, b, "binCode")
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
                                        naturalSort(x, y, "binCode")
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

            {showModal && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modal}>
                        <DynamicForm
                            config={formConfig}
                            onSubmit={handleAdd}
                            onCancel={() => setShowModal(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

/* COLUMN */
function Column({ title, children }) {
    return (
        <div style={styles.column}>
            <h3>{title}</h3>
            <div style={styles.grid}>{children}</div>
        </div>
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
    },
    grid: {
        display: "grid",
        gridTemplateColumns:
            "repeat(auto-fill, minmax(90px,1fr))",
        gap: "10px",
    },
    modalOverlay: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.3)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    },
    modal: {
        background: "#fff",
        padding: "20px",
        borderRadius: "12px",
        width: "320px",
    },
    loading: {
        padding: "20px",
        textAlign: "center",
    },
};