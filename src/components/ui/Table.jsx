export default function Table({ columns, data }) {
    return (
        <table style={styles.table}>
            <thead style={styles.thead}>
                <tr>
                    {columns.map((col) => (
                        <th key={col.accessor} style={styles.th}>
                            {col.header}
                        </th>
                    ))}
                </tr>
            </thead>

            <tbody>
                {data.map((row, i) => (
                    <tr key={i}>
                        {columns.map((col) => (
                            <td key={col.accessor} style={styles.td}>
                                {col.render ? col.render(row) : row[col.accessor]}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

const styles = {
    table: {
        width: "100%",
        borderCollapse: "collapse",
        minWidth: "800px",
    },

    thead: {
        position: "sticky",
        top: 0,
        background: "#fff",
        zIndex: 1,
    },

    th: {
        textAlign: "left",
        padding: "12px",
        borderBottom: "1px solid #ddd",
    },

    td: {
        padding: "12px",
        borderBottom: "1px solid #eee",
        whiteSpace: "nowrap",
    },
};