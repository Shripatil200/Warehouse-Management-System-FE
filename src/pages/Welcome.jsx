import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Activity, Boxes, ArrowRight, ShieldCheck, Zap } from "lucide-react";
// Remove local background image if any, we'll use a dynamic pure CSS / modern layout

export default function Welcome() {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div style={styles.page}>
      {/* 🔝 NAVBAR */}
      <nav style={{ ...styles.navbar, background: scrolled ? 'var(--glass-bg)' : 'transparent', backdropFilter: scrolled ? 'blur(12px)' : 'none', borderBottom: scrolled ? '1px solid var(--glass-border)' : '1px solid transparent' }}>
        <div style={styles.navInner}>
          <div style={styles.logoContainer}>
            <Boxes size={28} color="var(--accent-primary)" />
            <h2 style={styles.logo}>WMS Pro</h2>
          </div>

          <div style={styles.navRight}>
            <button
              className="btn-secondary"
              style={{ padding: '8px 16px', fontSize: '14px' }}
              onClick={() => navigate("/login")}
            >
              Log in
            </button>
            <button
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '14px' }}
              onClick={() => setOpenDialog(true)}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* 🌆 HERO */}
      <section style={styles.hero}>
        {/* Dynamic Background Elements */}
        <div style={styles.blob1} className="animate-float"></div>
        <div style={styles.blob2} className="animate-float" style={{ ...styles.blob2, animationDelay: '2s' }}></div>

        <div style={styles.heroContent} className="animate-fade-in">
          <div style={styles.badge}>
            <Zap size={14} color="#f59e0b" />
            <span>Next-Gen Warehouse Management</span>
          </div>
          
          <h1 style={styles.title}>
            Master Your Inventory with <span style={styles.textGradient}>Intelligent Control</span>
          </h1>

          <p style={styles.subtitle}>
            Empower your supply chain with real-time analytics, automated tracking, and multi-tenant warehouse architecture designed for scale.
          </p>

          <div style={styles.heroActions}>
            <button
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' }}
              onClick={() => setOpenDialog(true)}
            >
              Start Building Now <ArrowRight size={18} />
            </button>
            <button
              className="btn-secondary"
              style={{ fontSize: '16px' }}
              onClick={() => {
                document.getElementById('features').scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore Features
            </button>
          </div>
        </div>
      </section>

      {/* ⭐ FEATURES */}
      <section id="features" style={styles.features}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Everything You Need to Scale</h2>
          <p style={styles.sectionSubtitle}>Robust tools engineered for high-performance warehousing.</p>
        </div>

        <div style={styles.featureGrid}>
          <div className="glass-panel" style={styles.card}>
            <div style={styles.iconWrapper}><Activity color="#3b82f6" size={24} /></div>
            <h3 style={styles.cardTitle}>Real-time Analytics</h3>
            <p style={styles.cardDesc}>Instant insights into stock levels, movement trends, and operational efficiency.</p>
          </div>
          
          <div className="glass-panel" style={styles.card}>
            <div style={{ ...styles.iconWrapper, background: 'rgba(16, 185, 129, 0.1)' }}><Package color="#10b981" size={24} /></div>
            <h3 style={styles.cardTitle}>Smart Inventory Tracking</h3>
            <p style={styles.cardDesc}>Automated barcode scanning, categorical management, and low-stock alerts.</p>
          </div>

          <div className="glass-panel" style={styles.card}>
            <div style={{ ...styles.iconWrapper, background: 'rgba(139, 92, 246, 0.1)' }}><ShieldCheck color="#8b5cf6" size={24} /></div>
            <h3 style={styles.cardTitle}>Secure Multi-Tenancy</h3>
            <p style={styles.cardDesc}>Isolated workspaces per warehouse with role-based access control built-in.</p>
          </div>
        </div>
      </section>

      {/* 📞 FOOTER */}
      <footer style={styles.footer}>
        <div style={styles.footerContent}>
          <div style={styles.logoContainer}>
            <Boxes size={24} color="var(--text-secondary)" />
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>WMS Pro</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            © {new Date().getFullYear()} Warehouse Management System. All rights reserved.
          </p>
        </div>
      </footer>

      {/* 💬 DIALOG */}
      {openDialog && (
        <div style={styles.dialogOverlay}>
          <div className="glass-panel animate-fade-in" style={{ ...styles.dialog, maxWidth: '440px' }}>
            <div style={styles.dialogIcon}>
              <Boxes size={32} color="var(--accent-primary)" />
            </div>
            <h3 style={{ marginBottom: '8px', fontSize: '24px' }}>Welcome to WMS Pro</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Select a portal to access your workspace.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div style={styles.portalChoice}>
                <h4 style={styles.portalTitle}>Warehouse Environment</h4>
                <p style={styles.portalDesc}>For managers, administrators, and staff operators.</p>
                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button className="btn-secondary" style={{ flex: 1, padding: '8px' }} onClick={() => navigate("/login")}>Login</button>
                  <button className="btn-primary" style={{ flex: 1, padding: '8px' }} onClick={() => navigate("/create-warehouse")}>Setup</button>
                </div>
              </div>

              <div style={styles.portalChoice}>
                <h4 style={styles.portalTitle}>Consignment Supplier</h4>
                <p style={styles.portalDesc}>For suppliers managing agreements, stock catalogs, and yield payments.</p>
                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button className="btn-secondary" style={{ flex: 1, padding: '8px' }} onClick={() => navigate("/login")}>Login</button>
                  <button className="btn-primary" style={{ flex: 1, padding: '8px', background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)' }} onClick={() => navigate("/supplier-register")}>Register</button>
                </div>
              </div>
            </div>

            <button
              className="btn-secondary"
              style={{ width: '100%', padding: '10px' }}
              onClick={() => setOpenDialog(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },

  /* NAVBAR */
  navbar: {
    position: "fixed",
    top: 0,
    width: "100%",
    zIndex: 1000,
    transition: "all 0.3s ease",
  },

  navInner: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "16px 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  logoContainer: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  logo: {
    fontWeight: "700",
    fontSize: "22px",
    letterSpacing: "-0.5px",
  },

  navRight: {
    display: "flex",
    gap: "12px",
  },

  /* HERO */
  hero: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    paddingTop: "80px",
  },

  blob1: {
    position: "absolute",
    top: "20%",
    left: "15%",
    width: "400px",
    height: "400px",
    background: "var(--accent-gradient)",
    filter: "blur(100px)",
    opacity: 0.15,
    borderRadius: "50%",
    zIndex: 0,
  },

  blob2: {
    position: "absolute",
    bottom: "10%",
    right: "15%",
    width: "300px",
    height: "300px",
    background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
    filter: "blur(100px)",
    opacity: 0.15,
    borderRadius: "50%",
    zIndex: 0,
  },

  heroContent: {
    position: "relative",
    zIndex: 2,
    maxWidth: "800px",
    padding: "20px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },

  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 12px",
    background: "rgba(245, 158, 11, 0.1)",
    border: "1px solid rgba(245, 158, 11, 0.2)",
    borderRadius: "20px",
    color: "#f59e0b",
    fontSize: "12px",
    fontWeight: "600",
    marginBottom: "24px",
    letterSpacing: "0.5px",
    textTransform: "uppercase",
  },

  title: {
    fontSize: "clamp(40px, 5vw, 64px)",
    lineHeight: "1.1",
    marginBottom: "24px",
    fontWeight: "800",
    letterSpacing: "-1px",
  },

  textGradient: {
    background: "var(--accent-gradient)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },

  subtitle: {
    fontSize: "clamp(16px, 2vw, 20px)",
    lineHeight: "1.6",
    marginBottom: "40px",
    color: "var(--text-secondary)",
    maxWidth: "600px",
  },

  heroActions: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
    justifyContent: "center",
  },

  /* FEATURES */
  features: {
    padding: "100px 24px",
    position: "relative",
    zIndex: 2,
    background: "linear-gradient(to bottom, transparent, var(--bg-secondary))",
  },

  sectionHeader: {
    textAlign: "center",
    marginBottom: "64px",
  },

  sectionTitle: {
    fontSize: "36px",
    fontWeight: "700",
    marginBottom: "16px",
  },

  sectionSubtitle: {
    color: "var(--text-secondary)",
    fontSize: "18px",
  },

  featureGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "32px",
    maxWidth: "1200px",
    margin: "0 auto",
  },

  card: {
    padding: "32px",
    textAlign: "left",
    transition: "transform 0.3s ease",
    cursor: "default",
  },

  iconWrapper: {
    width: "48px",
    height: "48px",
    borderRadius: "12px",
    background: "rgba(59, 130, 246, 0.1)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "24px",
  },

  cardTitle: {
    fontSize: "20px",
    marginBottom: "12px",
    fontWeight: "600",
  },

  cardDesc: {
    color: "var(--text-secondary)",
    lineHeight: "1.6",
  },

  /* FOOTER */
  footer: {
    padding: "32px 24px",
    borderTop: "1px solid var(--glass-border)",
    background: "var(--bg-secondary)",
    marginTop: "auto",
  },

  footerContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
  },

  /* DIALOG */
  dialogOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(15, 23, 42, 0.8)",
    backdropFilter: "blur(4px)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2000,
  },

  dialog: {
    padding: "40px",
    width: "100%",
    maxWidth: "400px",
    textAlign: "center",
  },

  dialogIcon: {
    width: "64px",
    height: "64px",
    borderRadius: "50%",
    background: "rgba(59, 130, 246, 0.1)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 24px",
  },

  portalChoice: {
    background: "rgba(255, 255, 255, 0.03)",
    border: "1px solid var(--glass-border)",
    padding: "16px",
    borderRadius: "12px",
    textAlign: "left",
  },
  portalTitle: {
    fontSize: "16px",
    fontWeight: "600",
    marginBottom: "4px",
    color: "var(--text-primary)",
  },
  portalDesc: {
    fontSize: "12px",
    color: "var(--text-secondary)",
    margin: 0,
  },
};