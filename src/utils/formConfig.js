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
                    onChange: (v) => setInputValue(v.toUpperCase()),
                },
            ],
        };
    }

    if (addContext === "bin") {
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
    }

    return { title: "", fields: [] };
};