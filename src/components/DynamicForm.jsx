export default function DynamicForm({ config, onSubmit }) {
    return (
        <>
            <h3>{config.title}</h3>

            {config.fields.map((field, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <label>{field.label}</label>

                    {field.type === "display" ? (
                        <div style={{ fontWeight: "bold" }}>{field.value}</div>
                    ) : (
                        <input
                            type={field.type}
                            value={field.value}
                            placeholder={field.placeholder}
                            onChange={(e) => field.onChange(e.target.value)}
                        />
                    )}
                </div>
            ))}

            <button onClick={onSubmit}>Create</button>
        </>
    );
}