export const menuItems = [
    { label: "Analysis", path: "/dashboard/analysis" },
    { label: "Warehouse", path: "/dashboard/warehouse" },
    { label: "Users", path: "/dashboard/users" },
    { label: "Inventory", path: "/dashboard/inventory" },
    { label: "Orders", path: "/dashboard/orders" },
    { label: "Purchase", path: "/dashboard/purchase" },
    { label: "Consignments", path: "/dashboard/consignments" },
    { label: "Tasks", path: "/dashboard/tasks" },
    { label: "Reports", path: "/dashboard/reports" }
];

export const getMenuItemsByRole = (role) => {
    if (role === "OPERATOR") {
        return [
            { label: "Console", path: "/dashboard/operator-console" }
        ];
    }
    if (role === "ADMIN" || role === "MANAGER") {
        return [
            { label: "Analysis", path: "/dashboard/analysis" },
            { label: "Warehouse", path: "/dashboard/warehouse" },
            { label: "Users", path: "/dashboard/users" },
            { label: "Inventory", path: "/dashboard/inventory" },
            { label: "Orders", path: "/dashboard/orders" },
            { label: "Purchase", path: "/dashboard/purchase" },
            { label: "Consignments", path: "/dashboard/consignments" },
            { label: "Tasks", path: "/dashboard/tasks" },
            { label: "Reports", path: "/dashboard/reports" }
        ];
    }
    return [];
};