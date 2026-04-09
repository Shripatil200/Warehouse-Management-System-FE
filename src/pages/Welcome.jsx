import { useState } from "react";
import { useNavigate } from "react-router-dom";
import warehouseImg from "../assets/warehouse.jpg";

export default function Welcome() {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);

  return (
    <div style={styles.page}>

      {/* 🔝 NAVBAR */}
      <nav style={styles.navbar}>
        <div style={styles.navInner}>
          <h2 style={styles.logo}>WMS</h2>

          <div style={styles.navRight}>
            <button
              style={styles.navBtn}
              onClick={() => navigate("/login")}
            >
              Login
            </button>

            <button
              style={styles.navPrimaryBtn}
              onClick={() => setOpenDialog(true)}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* 🌆 HERO */}
      <section style={styles.hero}>
        <img src={warehouseImg} alt="warehouse" style={styles.bgImage} />
        <div style={styles.overlay} />

        <div style={styles.heroContent}>
          <h1 style={styles.title}>
            Smart Warehouse Management System
          </h1>

          <p style={styles.subtitle}>
            Manage inventory, track stock, and optimize warehouse operations
            with real-time insights and powerful tools.
          </p>

          <button
            style={styles.primaryBtn}
            onClick={() => setOpenDialog(true)}
          >
            Create Warehouse Now
          </button>
        </div>
      </section>

      {/* ⭐ FEATURES */}
      <section style={styles.features}>
        <h2>Why Choose Our System?</h2>

        <div style={styles.featureGrid}>
          <div style={styles.card}>📦 Real-time Inventory Tracking</div>
          <div style={styles.card}>📊 Analytics Dashboard</div>
          <div style={styles.card}>🏭 Multi-Warehouse Support</div>
        </div>
      </section>

      {/* 📞 FOOTER */}
      <footer style={styles.footer}>
        <p>© 2026 Warehouse Management System</p>
      </footer>

      {/* 💬 DIALOG */}
      {openDialog && (
        <div style={styles.dialogOverlay}>
          <div style={styles.dialog}>
            <h3>Get Started</h3>
            <p>Do you want to create a new warehouse?</p>

            <div style={{ marginTop: "20px" }}>
              <button
                style={styles.primaryBtn}
                onClick={() => navigate("/create-warehouse")}
              >
                Yes, Create
              </button>

              <button
                style={styles.secondaryBtn}
                onClick={() => setOpenDialog(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    margin: 0,
    padding: 0,
    fontFamily: "Arial, sans-serif",
  },

  /* NAVBAR */
  navbar: {
    position: "fixed",
    top: 0,
    width: "100%",
    background: "#0f172a",
    zIndex: 1000,
  },

  navInner: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "15px 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    color: "#fff",
  },

  logo: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: "20px",
  },

  navRight: {
    display: "flex",
    gap: "10px",
  },

  navBtn: {
    padding: "8px 16px",
    background: "transparent",
    color: "#fff",
    border: "1px solid #fff",
    borderRadius: "6px",
    cursor: "pointer",
  },

  navPrimaryBtn: {
    padding: "8px 16px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },

  /* HERO */
  hero: {
    height: "100vh",
    position: "relative",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    paddingTop: "80px",
  },

  bgImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
    objectFit: "cover",
    zIndex: 0,
  },

  overlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.7)",
    zIndex: 1,
  },

  heroContent: {
    position: "relative",
    zIndex: 2,
    color: "#fff",
    maxWidth: "700px",
    padding: "20px",
  },

  title: {
    fontSize: "42px",
    marginBottom: "20px",
    fontWeight: "bold",
  },

  subtitle: {
    fontSize: "18px",
    marginBottom: "30px",
    color: "#e5e7eb",
  },

  primaryBtn: {
    padding: "14px 24px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(37,99,235,0.4)",
  },

  secondaryBtn: {
    padding: "12px 20px",
    background: "#ccc",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    marginLeft: "10px",
  },

  /* FEATURES */
  features: {
    padding: "60px 20px",
    textAlign: "center",
  },

  featureGrid: {
    display: "flex",
    justifyContent: "center",
    gap: "20px",
    marginTop: "20px",
    flexWrap: "wrap",
  },

  card: {
    padding: "20px",
    background: "#f4f4f4",
    borderRadius: "10px",
    width: "250px",
    fontWeight: "bold",
  },

  /* FOOTER */
  footer: {
    padding: "20px",
    background: "#0f172a",
    color: "#fff",
    textAlign: "center",
  },

  /* DIALOG */
  dialogOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2000,
  },

  dialog: {
    background: "#fff",
    padding: "30px",
    borderRadius: "10px",
    textAlign: "center",
    width: "300px",
  },
};