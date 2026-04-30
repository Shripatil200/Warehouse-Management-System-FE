import Input from "./ui/Input";
import Button from "./ui/Button";

export default function DynamicForm({ config, onSubmit, onCancel }) {
    return (
        <>
            <h3 style={{ marginBottom: "12px" }}>
                {config.title}
            </h3>

            {config.fields.map((field, i) => {
                /* ✅ DISPLAY FIELD */
                if (field.type === "display") {
                    return (
                        <div key={i} style={styles.field}>
                            <label style={styles.label}>
                                {field.label}
                            </label>
                            <div style={styles.display}>
                                {field.value}
                            </div>
                        </div>
                    );
                }

                /* ✅ NEW: CUSTOM FIELD (SAFE ADDITION) */
                if (field.type === "custom") {
                    return (
                        <div key={i} style={styles.field}>
                            <label style={styles.label}>
                                {field.label}
                            </label>
                            {field.render()}
                        </div>
                    );
                }

                /* ✅ EXISTING SELECT (UNCHANGED) */
                if (field.type === "select") {
                    return (
                        <div key={i} style={styles.field}>
                            <label style={styles.label}>
                                {field.label}
                            </label>
                            <select
                                value={field.value ?? ""}
                                onChange={(e) =>
                                    field.onChange(e.target.value)
                                }
                                style={styles.input}
                            >
                                {(field.options || []).map((opt) => (
                                    <option key={opt} value={opt}>
                                        {opt}
                                    </option>
                                ))}
                            </select>
                        </div>
                    );
                }

                /* ✅ DEFAULT INPUT (UNCHANGED) */
                return (
                    <Input
                        key={i}
                        label={field.label}
                        type={field.type || "text"}
                        value={field.value ?? ""}
                        placeholder={field.placeholder || ""}
                        onChange={(e) =>
                            field.onChange(e.target.value)
                        }
                    />
                );
            })}

            {/* ✅ BUTTON ROW */}
            <div style={styles.actions}>
                <Button onClick={onSubmit}>
                    {config.submitLabel || "Create"}
                </Button>

                <Button type="secondary" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </>
    );
}

const styles = {
    field: {
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        marginBottom: "10px",
    },

    label: {
        fontSize: "14px",
    },

    input: {
        padding: "10px",
        borderRadius: "6px",
        border: "1px solid #ccc",
    },

    display: {
        fontWeight: "bold",
        padding: "6px 0",
    },

    actions: {
        display: "flex",
        gap: "10px",
        marginTop: "12px",
    },
};