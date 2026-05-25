export const menuItems = [
    { label: "Analysis", path: "/dashboard/analysis" },
    { label: "Warehouse", path: "/dashboard/warehouse" },
    { label: "Users", path: "/dashboard/users" },
    { label: "Inventory", path: "/dashboard/inventory" },
    { label: "Orders", path: "/dashboard/orders" },
    { label: "Purchase", path: "/dashboard/purchase" },
    { label: "Consignments", path: "/dashboard/consignments" },
    { label: "Tasks", path: "/dashboard/tasks" },
    { label: "Reports", path: "/dashboard/reports" },
    { label: "Product Master", path: "/dashboard/product-master" },
    { label: "Catalog", path: "/dashboard/catalog" }
];

export const getMenuItemsByRole = (role) => {
    if (role === "SUPPLIER") {
        return [
            { label: "Catalog", path: "/dashboard/catalog" },
            { label: "Product Master", path: "/dashboard/product-master" }
        ];
    }
    if (role === "OPERATOR") {
        return [
            { label: "Console", path: "/dashboard/operator-console" }
        ];
    }
    return [
        { label: "Analysis", path: "/dashboard/analysis" },
        { label: "Warehouse", path: "/dashboard/warehouse" },
        { label: "Users", path: "/dashboard/users" },
        { label: "Inventory", path: "/dashboard/inventory" },
        { label: "Orders", path: "/dashboard/orders" },
        { label: "Purchase", path: "/dashboard/purchase" },
        { label: "Consignments", path: "/dashboard/consignments" },
        { label: "Tasks", path: "/dashboard/tasks" },
        { label: "Reports", path: "/dashboard/reports" },
        { label: "Product Master", path: "/dashboard/product-master" }
    ];
};