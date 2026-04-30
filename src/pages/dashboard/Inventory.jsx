// src/pages/dashboard/Inventory.jsx

import React, { useEffect, useState } from "react";
import {
    getProducts,
    getCategories,
    createProduct,
    createCategory,
} from "../../services/inventoryService";

const Inventory = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [loading, setLoading] = useState(false);

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");

    const [productForm, setProductForm] = useState({
        name: "",
        sku: "",
        sellingPrice: "",
        categoryId: "",
    });

    const [categoryForm, setCategoryForm] = useState({
        name: "",
        parentCategoryId: "",
    });

    const [kpis, setKpis] = useState({
        totalSkus: 0,
        totalValue: 0,
        lowStock: 0,
    });

    /* =========================
       INITIAL LOAD
    ========================= */
    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [productRes, categoryRes] = await Promise.all([
                getProducts(),
                getCategories(),
            ]);

            const productList = productRes.data.content || [];
            const categoryList = categoryRes.data.content || [];

            setProducts(productList);
            setCategories(categoryList);

            calculateKPIs(productList);
        } finally {
            setLoading(false);
        }
    };

    /* =========================
       KPI LOGIC
    ========================= */
    const calculateKPIs = (data) => {
        let totalValue = 0;

        data.forEach((p) => {
            totalValue += Number(p.sellingPrice || 0);
        });

        setKpis({
            totalSkus: data.length,
            totalValue,
            lowStock: 0, // ⚠️ backend missing inventory fields
        });
    };

    /* =========================
       CREATE CATEGORY
    ========================= */
    const handleCreateCategory = async () => {
        await createCategory(categoryForm);
        setCategoryForm({ name: "", parentCategoryId: "" });
        loadData();
    };

    /* =========================
       CREATE PRODUCT
    ========================= */
    const handleCreateProduct = async () => {
        await createProduct(productForm);
        setProductForm({
            name: "",
            sku: "",
            sellingPrice: "",
            categoryId: "",
        });
        loadData();
    };

    /* =========================
       FILTERING
    ========================= */
    const filteredProducts = products.filter((p) => {
        return (
            p.name.toLowerCase().includes(search.toLowerCase()) &&
            (!categoryFilter || p.categoryId === categoryFilter)
        );
    });

    /* =========================
       UI
    ========================= */
    return (
        <div style={{ padding: 20 }}>
            <h2>Inventory</h2>

            {/* KPI */}
            <div style={{ display: "flex", gap: 20 }}>
                <div>📦 SKUs: {kpis.totalSkus}</div>
                <div>💰 Value: ₹{kpis.totalValue}</div>
                <div>⚠️ Low Stock: {kpis.lowStock}</div>
            </div>

            {/* SEARCH + FILTER */}
            <div style={{ marginTop: 20 }}>
                <input
                    placeholder="Search product..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* TABLE */}
            <table border="1" width="100%" style={{ marginTop: 20 }}>
                <thead>
                    <tr>
                        <th>SKU</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Price</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredProducts.map((p) => {
                        const category = categories.find(
                            (c) => c.id === p.categoryId
                        );

                        return (
                            <tr key={p.id}>
                                <td>{p.sku}</td>
                                <td>{p.name}</td>
                                <td>{category?.name || "-"}</td>
                                <td>₹{p.sellingPrice}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {/* ADD PRODUCT */}
            <h3 style={{ marginTop: 30 }}>Add Product</h3>
            <input
                placeholder="Name"
                value={productForm.name}
                onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                }
            />
            <input
                placeholder="SKU"
                value={productForm.sku}
                onChange={(e) =>
                    setProductForm({ ...productForm, sku: e.target.value })
                }
            />
            <input
                type="number"
                placeholder="Price"
                value={productForm.sellingPrice}
                onChange={(e) =>
                    setProductForm({
                        ...productForm,
                        sellingPrice: e.target.value,
                    })
                }
            />

            <select
                value={productForm.categoryId}
                onChange={(e) =>
                    setProductForm({
                        ...productForm,
                        categoryId: e.target.value,
                    })
                }
            >
                <option value="">Select Category</option>
                {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                        {c.name}
                    </option>
                ))}
            </select>

            <button onClick={handleCreateProduct}>Add Product</button>

            {/* ADD CATEGORY */}
            <h3 style={{ marginTop: 30 }}>Add Category</h3>
            <input
                placeholder="Category Name"
                value={categoryForm.name}
                onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                }
            />

            <select
                value={categoryForm.parentCategoryId}
                onChange={(e) =>
                    setCategoryForm({
                        ...categoryForm,
                        parentCategoryId: e.target.value,
                    })
                }
            >
                <option value="">No Parent</option>
                {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                        {c.name}
                    </option>
                ))}
            </select>

            <button onClick={handleCreateCategory}>Add Category</button>

            {loading && <p>Loading...</p>}
        </div>
    );
};

export default Inventory;