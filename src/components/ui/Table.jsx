export default function Table({ columns, data }) {
    return (
        <table style={styles.table}>
            <thead>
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
                                {row[col.accessor]}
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
    },
    th: {
        textAlign: "left",
        padding: "10px",
        borderBottom: "1px solid #ddd",
    },
    td: {
        padding: "10px",
        borderBottom: "1px solid #eee",
    },
};