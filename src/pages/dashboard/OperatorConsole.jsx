import { useState, useEffect, useRef } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import {
    Play, CheckCircle, AlertTriangle, AlertCircle, RefreshCw,
    Send, Smartphone, Activity, Key, LogOut, Check, ArrowRight, Layers, Bell, Package, HelpCircle,
    ClipboardList, ScanLine, Shuffle, Barcode, Volume2, VolumeX, Camera, Download, Printer
} from "lucide-react";
import { startTask, completeTask, getCurrentTask, claimTask, holdTask, getPendingTasksQueue } from "../../services/taskService";
import { getOrderById, verifyAndPack, updateOrderStatus, recordShippingScan } from "../../services/orderService";
import { getPurchaseOrderById } from "../../services/purchaseOrderService";
import { transferStock, getProducts } from "../../services/inventoryService";
import { getProductBarcodeUrl } from "../../services/barcodeService";
import Snackbar from "../../components/Snackbar";

const BarcodeScanner = ({ onStart, onStop }) => {
    useEffect(() => {
        // Small delay ensures the DOM element is fully painted before html5-qrcode
        // tries to attach to it — fixes "reader element not found" on first mount.
        const timer = setTimeout(() => { onStart(); }, 100);
        return () => {
            clearTimeout(timer);
            onStop();
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps — mount/unmount ONLY

    return <div id="reader" style={styles.cameraVideo}></div>;
};

export default function OperatorConsole() {
    // Navigation tab state: 'TASK', 'SCANNER', 'TRANSFER', 'BARCODES'
    const [activeTab, setActiveTab] = useState("TASK");

    // Core states
    const [currentTask, setCurrentTask] = useState(null);
    const [orderDetails, setOrderDetails] = useState(null);
    const [loading, setLoading] = useState(false);
    const [taskActionLoading, setTaskActionLoading] = useState(false);
    const [notifications, setNotifications] = useState([
        { id: 1, title: "System Ready", message: "Awaiting tasks from manager queue...", type: "info", time: new Date() }
    ]);
    const [sseStatus, setSseStatus] = useState("DISCONNECTED");
    const [soundEnabled, setSoundEnabled] = useState(true);

    // Operator pending tasks states
    const [pendingTasks, setPendingTasks] = useState([]);
    const [pendingLoading, setPendingLoading] = useState(false);

    // Load operator pending tasks queue
    const loadPendingQueue = async () => {
        setPendingLoading(true);
        try {
            const res = await getPendingTasksQueue();
            setPendingTasks(res.data || []);
        } catch (err) {
            console.error("Failed to load pending queue:", err);
        } finally {
            setPendingLoading(false);
        }
    };

    // Pick verification form state (Tab 2)
    const [pickForm, setPickForm] = useState({
        scannedBinCode: "",
        scannedProductSku: "",
        quantity: 1,
        selectedItemId: ""
    });

    // Keep refs of state to avoid stale closures in html5-qrcode camera callback
    const pickFormRef = useRef(pickForm);
    pickFormRef.current = pickForm;

    const orderDetailsRef = useRef(orderDetails);
    orderDetailsRef.current = orderDetails;

    const currentTaskRef = useRef(currentTask);
    currentTaskRef.current = currentTask;

    const [activeScanField, setActiveScanField] = useState(null); // 'bin', 'product', 'shipping', or null
    const activeScanFieldRef = useRef(activeScanField);
    activeScanFieldRef.current = activeScanField;

    const [shippingBinCode, setShippingBinCode] = useState("");

    // Relocation/Putaway transfer form state (Tab 3)
    const [transferForm, setTransferForm] = useState({
        sourceItemId: "",
        targetBinId: "",
        quantity: 1
    });

    // Barcode Hub state (Tab 4)
    const [barcodeSku, setBarcodeSku] = useState("");
    const [barcodeUrl, setBarcodeUrl] = useState("");
    const [barcodeLoading, setBarcodeLoading] = useState(false);
    const [barcodeSourceType, setBarcodeSourceType] = useState("MANUAL"); // 'MANUAL' or 'CHECKLIST'
    const [barcodeProduct, setBarcodeProduct] = useState(null); // stores current item details

    // Camera streaming state
    const videoRef = useRef(null);
    const html5QrcodeRef = useRef(null);
    const [cameraActive, setCameraActive] = useState(false);

    const [snackbar, setSnackbar] = useState({ open: false, message: "", type: "success" });
    const esRef = useRef(null);

    // Initial setup
    useEffect(() => {
        loadActiveTask();
        connectSse();

        return () => {
            if (esRef.current) {
                esRef.current.close();
            }
            stopCamera();
        };
    }, []);



    // Poll pending tasks when operator has no active task and tab is TASK
    useEffect(() => {
        let interval;
        if (!currentTask && activeTab === "TASK") {
            loadPendingQueue();
            interval = setInterval(loadPendingQueue, 15000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [currentTask, activeTab]);



    // Load active task and populate related data
    const loadActiveTask = async () => {
        setLoading(true);
        try {
            const res = await getCurrentTask();
            if (res.data) {
                setCurrentTask(res.data);
                addNotification("Active Task Found", `Restored task ${res.data.type} from server.`, "success");

                // Fetch details based on task type
                if (res.data.type === "PICKING" && res.data.sourceOrderId) {
                    fetchOrder(res.data.sourceOrderId);
                } else if (res.data.type === "PUTAWAY" && res.data.sourcePurchaseOrderId) {
                    fetchPurchaseOrder(res.data.sourcePurchaseOrderId);
                }
            } else {
                setCurrentTask(null);
                setOrderDetails(null);
                loadPendingQueue();
            }
        } catch (err) {
            console.error("Failed to load active task:", err);
            showSnackbar("Failed to sync current task state", "error");
        } finally {
            setLoading(false);
        }
    };

    const fetchOrder = async (orderId) => {
        try {
            const res = await getOrderById(orderId);
            setOrderDetails(res.data);
            if (res.data.items && res.data.items.length > 0) {
                // Pre-select first item
                setPickForm(prev => ({
                    ...prev,
                    selectedItemId: res.data.items[0].inventoryItemId,
                    quantity: res.data.items[0].quantity
                }));
            }
        } catch (err) {
            console.error("Failed to load order items:", err);
            showSnackbar("Failed to load order picking directions", "error");
        }
    };

    const fetchPurchaseOrder = async (poId) => {
        try {
            const res = await getPurchaseOrderById(poId);
            setOrderDetails(res.data);
        } catch (err) {
            console.error("Failed to load purchase order items:", err);
            showSnackbar("Failed to load purchase order details", "error");
        }
    };

    // Connect to SSE stream
    const connectSse = () => {
        if (esRef.current) {
            esRef.current.close();
        }

        setSseStatus("CONNECTING");
        const token = localStorage.getItem("token");
        // Connect to stream
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "/api/v1";
        const resolvedBaseUrl = apiBaseUrl.startsWith("/")
            ? `${window.location.origin}${apiBaseUrl}`
            : apiBaseUrl.includes("localhost")
                ? apiBaseUrl.replace("localhost", window.location.hostname)
                : apiBaseUrl;
        const sseUrl = `${resolvedBaseUrl}/tasks/stream?token=${token}`;

        try {
            const es = new EventSource(sseUrl);
            esRef.current = es;

            es.addEventListener("CONNECTED", (e) => {
                setSseStatus("CONNECTED");
                try {
                    const data = JSON.parse(e.data);
                    addNotification("SSE connected", data.message || "Awaiting assignments...", "success");
                } catch {
                    addNotification("SSE connected", "Awaiting assignments...", "success");
                }
            });

            es.addEventListener("TASK_ASSIGNED", (e) => {
                try {
                    const task = JSON.parse(e.data);
                    setCurrentTask(task);
                    addNotification("New Task Assigned!", `${task.type} assigned at location: ${task.sourceLocation}`, "info");
                    showSnackbar(`New ${task.type} Task Assigned!`, "info");
                    playSound("success");

                    if (task.type === "PICKING" && task.sourceOrderId) {
                        fetchOrder(task.sourceOrderId);
                    } else if (task.type === "PUTAWAY" && task.sourcePurchaseOrderId) {
                        fetchPurchaseOrder(task.sourcePurchaseOrderId);
                    }
                } catch (err) {
                    console.error("Error parsing assigned task:", err);
                }
            });

            es.addEventListener("TASK_CREATED", (e) => {
                try {
                    const task = JSON.parse(e.data);
                    addNotification("New Queue Task Available", `New ${task.type} task is available in the queue.`, "info");
                    showSnackbar(`New ${task.type} Task Available!`, "info");
                    playSound("success");
                    loadPendingQueue(); // Refresh queue view
                } catch (err) {
                    console.error("Error parsing created task:", err);
                }
            });

            es.onerror = () => {
                setSseStatus("ERROR");
                addNotification("Connection Dropped", "SSE stream failed. Reconnecting in background.", "warning");
                es.close();
            };
        } catch (err) {
            setSseStatus("ERROR");
            console.error("SSE connection setup failed:", err);
        }
    };

    // Synthesize scan alert sound using browser Web Audio API
    const playSound = (type) => {
        if (!soundEnabled) return;
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            if (type === "success") {
                osc.frequency.setValueAtTime(1200, ctx.currentTime);
                gain.gain.setValueAtTime(0.08, ctx.currentTime);
                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                osc.stop(ctx.currentTime + 0.12);
            } else if (type === "error") {
                osc.frequency.setValueAtTime(240, ctx.currentTime);
                gain.gain.setValueAtTime(0.15, ctx.currentTime);
                osc.start();
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
                osc.stop(ctx.currentTime + 0.22);
            }
        } catch (e) {
            console.warn("Audio feedback not allowed by browser permissions.", e);
        }
    };

    const addNotification = (title, message, type = "info") => {
        setNotifications(prev => [
            {
                id: `${Date.now()}-${Math.random()}`,
                title,
                message,
                type,
                time: new Date()
            },
            ...prev.slice(0, 19) // Limit to last 20
        ]);
    };

    const handleStartTask = async () => {
        if (!currentTask) return;
        setTaskActionLoading(true);
        try {
            const res = await startTask(currentTask.taskId);
            setCurrentTask(res.data || { ...currentTask, status: "IN_PROGRESS" });
            addNotification("Task Started", `In-progress: ${currentTask.type}`, "success");
            showSnackbar("Task started! Secure scanning active.", "success");
            playSound("success");
        } catch (err) {
            showSnackbar(err.message || err.response?.data?.message || "Failed to start task", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    const handleCompleteTask = async () => {
        if (!currentTask) return;
        setTaskActionLoading(true);
        try {
            await completeTask(currentTask.taskId);
            addNotification("Task Completed", `Finished ${currentTask.type}. Status AVAILABLE.`, "success");
            showSnackbar("Task completed successfully!", "success");
            setCurrentTask(null);
            setOrderDetails(null);
            playSound("success");
            // Sync registry
            setTimeout(loadActiveTask, 1000);
        } catch (err) {
            showSnackbar(err.message || err.response?.data?.message || "Failed to mark task complete", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    const handleClaimTask = async (taskId) => {
        setTaskActionLoading(true);
        try {
            const res = await claimTask(taskId);
            setCurrentTask(res.data);
            addNotification("Task Claimed", `Successfully claimed task: ${res.data.type}`, "success");
            showSnackbar("Task claimed successfully!", "success");
            playSound("success");

            if (res.data.type === "PICKING" && res.data.sourceOrderId) {
                fetchOrder(res.data.sourceOrderId);
            } else if (res.data.type === "PUTAWAY" && res.data.sourcePurchaseOrderId) {
                fetchPurchaseOrder(res.data.sourcePurchaseOrderId);
            }
        } catch (err) {
            showSnackbar(err.message || err.response?.data?.message || "Failed to claim task", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    const handleHoldTask = async () => {
        if (!currentTask) return;
        setTaskActionLoading(true);
        try {
            await holdTask(currentTask.taskId);
            addNotification("Task On Hold", `Put task ${currentTask.type} on hold.`, "success");
            showSnackbar("Task put on hold.", "success");
            setCurrentTask(null);
            setOrderDetails(null);
            playSound("success");
            loadPendingQueue();
        } catch (err) {
            showSnackbar(err.message || err.response?.data?.message || "Failed to put task on hold", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Verify picking scan
    const handleVerifyPick = async (e) => {
        if (e) e.preventDefault();
        if (!currentTask || !currentTask.sourceOrderId) return;

        setTaskActionLoading(true);
        try {
            await verifyAndPack({
                orderId: currentTask.sourceOrderId,
                inventoryItemId: pickForm.selectedItemId,
                scannedBinCode: pickForm.scannedBinCode,
                scannedProductSku: pickForm.scannedProductSku,
                quantity: Number(pickForm.quantity)
            });

            addNotification("Scan Success", `Verified pick of ${pickForm.scannedProductSku} from ${pickForm.scannedBinCode}`, "success");
            showSnackbar("Pick verified and item packed!", "success");
            playSound("success");

            // Reset scan fields
            setPickForm(prev => ({
                ...prev,
                scannedBinCode: "",
                scannedProductSku: ""
            }));

            // Reload order to reflect current status
            fetchOrder(currentTask.sourceOrderId);
        } catch (err) {
            addNotification("Scan Mismatch", err.message || err.response?.data?.message || "Incorrect item or bin scanned", "error");
            showSnackbar(err.message || err.response?.data?.message || "Scan verification mismatch", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Pack the order after picking
    const handleConfirmPack = async () => {
        if (!orderDetails) return;
        setTaskActionLoading(true);
        try {
            await updateOrderStatus(orderDetails.id, "PACKED");
            addNotification("Order Packed", `Order ${orderDetails.orderNumber} status updated to PACKED`, "success");
            showSnackbar("Order packed successfully!", "success");
            playSound("success");
            fetchOrder(currentTask.sourceOrderId);
        } catch (err) {
            showSnackbar(err.message || err.response?.data?.message || "Failed to update status to PACKED", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Staging shipping scan
    const handleShippingScan = async (binCode) => {
        const task = currentTaskRef.current;
        if (!task || !task.sourceOrderId) return;
        setTaskActionLoading(true);
        try {
            await recordShippingScan(task.sourceOrderId, binCode);
            addNotification("Staged at Shipping", `Order staged in bin ${binCode}`, "success");
            showSnackbar(`Order staged at bin ${binCode}!`, "success");
            playSound("success");
            setShippingBinCode(""); // Clear scanned shipping bin code state
            fetchOrder(task.sourceOrderId);
        } catch (err) {
            addNotification("Staging Failed", err.message || err.response?.data?.message, "error");
            showSnackbar(err.message || err.response?.data?.message || "Invalid shipping bin scan", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Dispatch/Ship the order
    const handleConfirmShip = async () => {
        if (!orderDetails) return;
        setTaskActionLoading(true);
        try {
            await updateOrderStatus(orderDetails.id, "SHIPPED");
            addNotification("Order Shipped", `Order ${orderDetails.orderNumber} status updated to SHIPPED`, "success");
            showSnackbar("Order shipped successfully!", "success");
            playSound("success");
            fetchOrder(currentTask.sourceOrderId);
        } catch (err) {
            showSnackbar(err.message || err.response?.data?.message || "Failed to ship order", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Perform internal transfer (Relocation / Putaway)
    const handleVerifyTransfer = async (e) => {
        if (e) e.preventDefault();
        setTaskActionLoading(true);
        try {
            await transferStock({
                sourceItemId: transferForm.sourceItemId,
                targetBinId: transferForm.targetBinId,
                quantity: Number(transferForm.quantity)
            });

            addNotification("Transfer Success", `Moved item to bin: ${transferForm.targetBinId}`, "success");
            showSnackbar("Inventory transfer complete!", "success");
            playSound("success");

            // Reset fields
            setTransferForm({
                sourceItemId: "",
                targetBinId: "",
                quantity: 1
            });
        } catch (err) {
            addNotification("Transfer Error", err.message || err.response?.data?.message || "Failed to transfer item", "error");
            showSnackbar(err.message || err.response?.data?.message || "Inventory transfer failed", "error");
            playSound("error");
        } finally {
            setTaskActionLoading(false);
        }
    };

    // Generate Barcode
    const handleGenerateBarcode = async (skuCode) => {
        const target = skuCode || barcodeSku;
        if (!target) {
            showSnackbar("Please enter a SKU", "error");
            return;
        }
        setBarcodeLoading(true);
        try {
            if (barcodeUrl) {
                URL.revokeObjectURL(barcodeUrl);
            }
            const url = await getProductBarcodeUrl(target);
            setBarcodeUrl(url);
            showSnackbar("Barcode loaded successfully", "success");
            playSound("success");
        } catch (err) {
            showSnackbar("Barcode generation failed", "error");
            playSound("error");
        } finally {
            setBarcodeLoading(false);
        }
    };

    // Handle real-time camera decoded barcodes
    const handleBarcodeScanned = (decodedText) => {
        const cleanText = decodedText.trim();
        if (!cleanText) return;

        const field = activeScanFieldRef.current;
        if (field === "shipping") {
            setShippingBinCode(cleanText);
            addNotification("Scanned Shipping Bin", `Staging bin captured: ${cleanText}`, "info");
            playSound("success");
            showSnackbar(`Shipping bin scanned: ${cleanText}`, "success");
            setActiveScanField(null); // Turn off camera
        } else if (field === "bin") {
            setPickForm(prev => ({ ...prev, scannedBinCode: cleanText }));
            addNotification("Scanned Bin Label", `Bin code captured: ${cleanText}`, "info");
            playSound("success");
            showSnackbar(`Bin scanned: ${cleanText}`, "success");
            setActiveScanField(null); // Turn off camera
        } else if (field === "product") {
            setPickForm(prev => ({ ...prev, scannedProductSku: cleanText }));
            addNotification("Scanned Product SKU", `SKU captured: ${cleanText}`, "info");
            playSound("success");
            showSnackbar(`Product scanned: ${cleanText}`, "success");
            setActiveScanField(null); // Turn off camera
        }
    };

    // Camera setup using html5-qrcode
    const startCamera = async () => {
        try {
            // Ensure reader element is present in DOM before initializing
            const element = document.getElementById("reader");
            if (!element) {
                console.warn("Reader element not mounted yet — will retry");
                return;
            }

            // If an old instance exists and is scanning, nothing to do
            if (html5QrcodeRef.current) {
                try {
                    if (html5QrcodeRef.current.isScanning) return;
                } catch (_) { /* getState may throw if already cleared */ }
                // Clean up stale instance before creating a new one
                try { await html5QrcodeRef.current.clear(); } catch (_) { }
                html5QrcodeRef.current = null;
            }

            html5QrcodeRef.current = new Html5Qrcode("reader", {
                formatsToSupport: [
                    Html5QrcodeSupportedFormats.CODE_128,
                    Html5QrcodeSupportedFormats.CODE_39,
                    Html5QrcodeSupportedFormats.EAN_13,
                    Html5QrcodeSupportedFormats.EAN_8,
                    Html5QrcodeSupportedFormats.UPC_A,
                    Html5QrcodeSupportedFormats.UPC_E
                ],
                verbose: false
            });

            const config = {
                fps: 10,          // lower fps is more battery-friendly on phone
                aspectRatio: 1.777778,
                // Show the built-in torch button on supported phones
                showTorchButtonIfSupported: true
            };

            // Try enumerating cameras first; fall back to facingMode on error
            // (some browsers block getCameras until permission is granted)
            let cameraStarted = false;
            try {
                const devices = await Html5Qrcode.getCameras();
                if (devices && devices.length > 0) {
                    const backCamera = devices.find(d =>
                        /back|environment|rear/i.test(d.label)
                    );
                    const cameraId = backCamera ? backCamera.id : devices[0].id;
                    await html5QrcodeRef.current.start(
                        cameraId,
                        config,
                        (decodedText) => handleBarcodeScanned(decodedText),
                        () => { } // per-frame decode errors are expected noise
                    );
                    cameraStarted = true;
                }
            } catch (enumErr) {
                // getCameras may fail on first call if permission not yet granted;
                // fall through to facingMode fallback below
                console.warn("Camera enumeration failed, falling back to facingMode:", enumErr.message);
            }

            if (!cameraStarted) {
                // Fallback: let the browser pick the rear camera via constraint
                await html5QrcodeRef.current.start(
                    { facingMode: { ideal: "environment" } },
                    config,
                    (decodedText) => handleBarcodeScanned(decodedText),
                    () => { }
                );
            }

            setCameraActive(true);
        } catch (err) {
            console.error("Camera access failed:", err);
            setCameraActive(false);
            // Give the user a visible error instead of silent failure
            const reason = err?.message?.toLowerCase() || "";
            if (reason.includes("permission") || reason.includes("notallowed")) {
                showSnackbar("Camera permission denied. Please allow camera access in your browser settings.", "error");
            } else if (reason.includes("https") || reason.includes("secure")) {
                showSnackbar("Camera requires a secure (HTTPS) connection. Please use HTTPS.", "error");
            } else {
                showSnackbar("Could not open camera: " + (err?.message || "Unknown error"), "error");
            }
            // Clean up broken instance
            if (html5QrcodeRef.current) {
                try { await html5QrcodeRef.current.clear(); } catch (_) { }
                html5QrcodeRef.current = null;
            }
        }
    };

    const stopCamera = async () => {
        if (html5QrcodeRef.current) {
            try {
                if (html5QrcodeRef.current.isScanning) {
                    await html5QrcodeRef.current.stop();
                }
            } catch (err) {
                console.warn("Failed to stop scanner cleanly:", err);
            }
            try {
                // clear() removes the video element and releases the media stream track
                await html5QrcodeRef.current.clear();
            } catch (_) { }
            html5QrcodeRef.current = null;
        }
        setCameraActive(false);
    };

    const downscaleImage = (file, maxWidth = 800) => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob((blob) => {
                        const resizedFile = new File([blob], file.name, {
                            type: "image/jpeg",
                            lastModified: Date.now()
                        });
                        resolve(resizedFile);
                    }, "image/jpeg", 0.8);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        });
    };

    const handleFileScan = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        addNotification("Processing Image", "Optimizing image size...", "info");
        showSnackbar("Optimizing image...", "info");

        try {
            const optimizedFile = await downscaleImage(file, 800);

            addNotification("Processing Image", "Decoding barcode...", "info");
            showSnackbar("Scanning photo...", "info");

            // Instantiate temporary scanner on the hidden scan container
            const tempScanner = new Html5Qrcode("reader-file-scan-temp", {
                formatsToSupport: [
                    Html5QrcodeSupportedFormats.CODE_128,
                    Html5QrcodeSupportedFormats.CODE_39,
                    Html5QrcodeSupportedFormats.EAN_13,
                    Html5QrcodeSupportedFormats.EAN_8,
                    Html5QrcodeSupportedFormats.UPC_A,
                    Html5QrcodeSupportedFormats.UPC_E
                ]
            });
            const decodedText = await tempScanner.scanFile(optimizedFile, false);

            // Process the scanned text
            handleBarcodeScanned(decodedText);
            addNotification("File Scan Success", `Decoded barcode: ${decodedText}`, "success");
            showSnackbar(`Successfully scanned: ${decodedText}`, "success");
            playSound("success");
        } catch (err) {
            console.error("File scan failed:", err);
            addNotification("Scan Failed", "No barcode detected. Try taking a closer, clear, and well-lit photo.", "error");
            showSnackbar("No barcode found in photo", "error");
            playSound("error");
        }
    };

    const showSnackbar = (message, type = "success") => {
        setSnackbar({ open: true, message, type });
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case "URGENT": return { bg: "rgba(239, 68, 68, 0.2)", text: "#f87171", border: "rgba(239, 68, 68, 0.4)" };
            case "HIGH": return { bg: "rgba(245, 158, 11, 0.2)", text: "#fbbf24", border: "rgba(245, 158, 11, 0.4)" };
            default: return { bg: "rgba(59, 130, 246, 0.2)", text: "#60a5fa", border: "rgba(59, 130, 246, 0.4)" };
        }
    };

    const handlePrintBarcode = () => {
        const printWindow = window.open("", "_blank");
        printWindow.document.write(`
            <html>
                <head><title>Print Barcode - ${barcodeSku}</title></head>
                <body style="display:flex;flex-direction:column;justify-content:center;align-items:center;height:100vh;margin:0;font-family:sans-serif;">
                    <h3>SKU: ${barcodeSku}</h3>
                    <img src="${barcodeUrl}" style="width:300px;image-rendering:pixelated;" />
                    <p style="font-size:14px;margin-top:20px;">WMS Pro Printed Label</p>
                    <script>
                        window.onload = function() {
                            window.print();
                            window.close();
                        }
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    return (
        <div style={styles.appViewport}>
            {/* Top Bar */}
            <div style={styles.topBar}>
                <div style={styles.topBarLeft}>
                    <Smartphone size={20} color="var(--accent-primary)" />
                    <span style={styles.topBarTitle}>Operator Terminal</span>
                </div>
                <div style={styles.topBarRight}>
                    <button
                        style={styles.soundToggle}
                        onClick={() => setSoundEnabled(prev => !prev)}
                        title={soundEnabled ? "Disable beep sound" : "Enable beep sound"}
                    >
                        {soundEnabled ? <Volume2 size={18} color="#10b981" /> : <VolumeX size={18} color="#ef4444" />}
                    </button>
                    <span style={{
                        ...styles.statusBadge,
                        borderColor: sseStatus === "CONNECTED" ? "#10b981" : sseStatus === "CONNECTING" ? "#f59e0b" : "#ef4444",
                        color: sseStatus === "CONNECTED" ? "#10b981" : sseStatus === "CONNECTING" ? "#f59e0b" : "#ef4444",
                        background: sseStatus === "CONNECTED" ? "rgba(16, 185, 129, 0.1)" : sseStatus === "CONNECTING" ? "rgba(245, 158, 11, 0.1)" : "rgba(239, 68, 68, 0.1)"
                    }}>
                        {sseStatus}
                    </span>
                    <button style={styles.refreshBtn} onClick={() => { loadActiveTask(); connectSse(); }}>
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            {/* Scrollable View Area */}
            <div style={styles.mainScrollable}>

                {/* 📋 TAB 1: ACTIVE TASK */}
                {activeTab === "TASK" && (
                    <div style={styles.tabContent} className="animate-fade-in">
                        {loading ? (
                            <div style={styles.centeredLoader}>
                                <div className="spinner"></div>
                                <p style={{ marginTop: "12px", color: "var(--text-secondary)" }}>Refreshing registry...</p>
                            </div>
                        ) : currentTask ? (
                            <div style={styles.cardList}>
                                <div style={styles.mobileCard} className="glass-panel">
                                    <div style={styles.cardHeader}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <Activity size={18} color="var(--accent-primary)" />
                                            <span style={styles.cardTitle}>Assigned Work Unit</span>
                                        </div>
                                        <span style={{
                                            ...styles.priorityLabel,
                                            ...getPriorityColor(currentTask.priority)
                                        }}>
                                            {currentTask.priority}
                                        </span>
                                    </div>

                                    <div style={styles.infoFields}>
                                        <div style={styles.infoRow}>
                                            <span style={styles.infoLabel}>Task ID</span>
                                            <span style={styles.infoValueMonospace}>{currentTask.taskId.slice(0, 8)}...</span>
                                        </div>
                                        <div style={styles.infoRow}>
                                            <span style={styles.infoLabel}>Work Type</span>
                                            <span style={{ ...styles.infoValue, fontWeight: "700", color: "var(--accent-primary)" }}>{currentTask.type}</span>
                                        </div>
                                        <div style={styles.infoRow}>
                                            <span style={styles.infoLabel}>Source Location</span>
                                            <span style={styles.infoValueHighlight}>{currentTask.sourceLocation || "DOCK_RECEIVING"}</span>
                                        </div>
                                        {currentTask.destinationLocation && (
                                            <div style={styles.infoRow}>
                                                <span style={styles.infoLabel}>Target Location</span>
                                                <span style={styles.infoValueHighlightGreen}>{currentTask.destinationLocation}</span>
                                            </div>
                                        )}
                                        {currentTask.notes && (
                                            <div style={styles.notesBlock}>
                                                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-secondary)" }}>INSTRUCTIONS:</span>
                                                <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#f59e0b" }}>{currentTask.notes}</p>
                                            </div>
                                        )}
                                    </div>

                                    <div style={{ marginTop: "24px" }}>
                                        {currentTask.status === "ASSIGNED" ? (
                                            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                                <button
                                                    className="btn-primary"
                                                    style={styles.fullWidthBtn}
                                                    onClick={handleStartTask}
                                                    disabled={taskActionLoading}
                                                >
                                                    <Play size={18} /> Start Work Operation
                                                </button>
                                                <button
                                                    className="btn-secondary"
                                                    style={{ ...styles.fullWidthBtn, color: "#f59e0b", borderColor: "rgba(245, 158, 11, 0.4)" }}
                                                    onClick={handleHoldTask}
                                                    disabled={taskActionLoading}
                                                >
                                                    <AlertTriangle size={18} /> Put Task on Hold
                                                </button>
                                            </div>
                                        ) : (
                                            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                                <button
                                                    className="btn-primary"
                                                    style={{ ...styles.fullWidthBtn, background: "var(--accent-gradient)" }}
                                                    onClick={() => setActiveTab("SCANNER")}
                                                >
                                                    <ScanLine size={18} /> Go to Scan Verification
                                                </button>
                                                <div style={{ display: "flex", gap: "10px" }}>
                                                    <button
                                                        className="btn-secondary"
                                                        style={{ flex: 1, color: "var(--success)", borderColor: "rgba(16, 185, 129, 0.4)" }}
                                                        onClick={handleCompleteTask}
                                                        disabled={taskActionLoading}
                                                    >
                                                        <CheckCircle size={18} /> Complete Task
                                                    </button>
                                                    <button
                                                        className="btn-secondary"
                                                        style={{ flex: 1, color: "#f59e0b", borderColor: "rgba(245, 158, 11, 0.4)" }}
                                                        onClick={handleHoldTask}
                                                        disabled={taskActionLoading}
                                                    >
                                                        <AlertTriangle size={18} /> Hold Task
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Order details card helper */}
                                {currentTask.status === "IN_PROGRESS" && orderDetails && (
                                    <div style={styles.mobileCard} className="glass-panel">
                                        <div style={styles.cardHeader}>
                                            <span style={styles.cardTitle}>
                                                {currentTask.type === "PUTAWAY" ? "Putaway Checklist" : "Fulfillment Checklist"}
                                            </span>
                                            <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                                                {currentTask.type === "PUTAWAY" ? `PO ID: ${orderDetails.id?.substring(0, 8).toUpperCase() || ""}` : orderDetails.orderNumber}
                                            </span>
                                        </div>
                                        <div style={styles.checklistFeed}>
                                            {currentTask.type === "PUTAWAY" ? (
                                                orderDetails.items?.map((item) => (
                                                    <div
                                                        key={item.sku}
                                                        style={{
                                                            ...styles.checklistItem,
                                                            borderColor: "var(--glass-border)",
                                                            background: "transparent"
                                                        }}
                                                    >
                                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                            <span style={{ fontWeight: "700", fontSize: "14px" }}>{item.productName}</span>
                                                            <span style={{ fontWeight: "bold", color: "var(--success)" }}>Qty: {item.quantity}</span>
                                                        </div>
                                                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px", fontSize: "11px", color: "var(--text-secondary)", alignItems: "center" }}>
                                                            <span>SKU: {item.sku}</span>
                                                            <span>Zone: RECEIVING -{">"} BULK</span>
                                                        </div>
                                                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
                                                            <button
                                                                className="btn-secondary"
                                                                style={{ padding: "4px 8px", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}
                                                                onClick={() => {
                                                                    setBarcodeSku(item.sku);
                                                                    setBarcodeProduct(item);
                                                                    setBarcodeSourceType("CHECKLIST");
                                                                    setActiveTab("BARCODES");
                                                                    handleGenerateBarcode(item.sku);
                                                                }}
                                                            >
                                                                <Barcode size={12} /> Print Barcode
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                orderDetails.items?.map((item) => (
                                                    <div
                                                        key={item.inventoryItemId}
                                                        style={{
                                                            ...styles.checklistItem,
                                                            borderColor: pickForm.selectedItemId === item.inventoryItemId ? "var(--accent-primary)" : "var(--glass-border)",
                                                            background: pickForm.selectedItemId === item.inventoryItemId ? "rgba(59, 130, 246, 0.08)" : "transparent"
                                                        }}
                                                    >
                                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                            <span style={{ fontWeight: "700", fontSize: "14px" }}>{item.productName}</span>
                                                            <span style={{ fontWeight: "bold", color: "var(--accent-primary)" }}>Qty: {item.quantity}</span>
                                                        </div>
                                                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px", fontSize: "11px", color: "var(--text-secondary)" }}>
                                                            <span>SKU: {item.sku}</span>
                                                            <span>Bin: {item.binCode}</span>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div style={styles.cardList}>
                                <div style={styles.mobileCard} className="glass-panel">
                                    <div style={styles.cardHeader}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <ClipboardList size={18} color="var(--accent-primary)" />
                                            <span style={styles.cardTitle}>Your Task Queue</span>
                                        </div>
                                        <button
                                            style={styles.inlineRefreshBtn}
                                            onClick={loadPendingQueue}
                                            disabled={pendingLoading}
                                        >
                                            <RefreshCw size={14} className={pendingLoading ? "animate-spin" : ""} />
                                        </button>
                                    </div>

                                    {pendingLoading ? (
                                        <div style={{ textAlign: "center", padding: "30px", color: "var(--text-secondary)" }}>
                                            Loading pending tasks...
                                        </div>
                                    ) : pendingTasks.length === 0 ? (
                                        <div style={styles.standbyViewEmpty}>
                                            <Activity size={40} color="var(--text-secondary)" style={{ animation: "pulse 2s infinite" }} />
                                            <h4 style={{ fontSize: "16px", fontWeight: "700", marginTop: "12px" }}>No Tasks Pending</h4>
                                            <p style={{ fontSize: "12px", color: "var(--text-secondary)", maxWidth: "240px", margin: "4px auto 0 auto", lineHeight: "1.5" }}>
                                                Queue is empty. New tasks matching your specialty will appear here.
                                            </p>
                                        </div>
                                    ) : (
                                        <div style={styles.queueList}>
                                            {pendingTasks.map((task) => (
                                                <div
                                                    key={task.taskId}
                                                    style={styles.queueItem}
                                                >
                                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                                        <div>
                                                            <span style={{
                                                                fontWeight: "700",
                                                                color: "var(--accent-primary)",
                                                                fontSize: "14px"
                                                            }}>
                                                                {task.type}
                                                            </span>
                                                            <span style={{
                                                                fontSize: "11px",
                                                                color: "var(--text-secondary)",
                                                                marginLeft: "8px"
                                                            }}>
                                                                #{task.taskId.slice(0, 6)}
                                                            </span>
                                                        </div>
                                                        <span style={{
                                                            ...styles.priorityLabelInline,
                                                            ...getPriorityColor(task.priority)
                                                        }}>
                                                            {task.priority}
                                                        </span>
                                                    </div>

                                                    <div style={{ marginTop: "8px", fontSize: "13px" }}>
                                                        <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-primary)" }}>
                                                            <span>From: <strong>{task.sourceLocation || "DOCK"}</strong></span>
                                                            {task.destinationLocation && <span>To: <strong>{task.destinationLocation}</strong></span>}
                                                        </div>
                                                        {task.notes && (
                                                            <p style={{ margin: "4px 0 0 0", color: "#f59e0b", fontSize: "12px" }}>
                                                                {task.notes}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <button
                                                        className="btn-primary"
                                                        style={{ ...styles.fullWidthBtn, marginTop: "12px", padding: "6px 12px", fontSize: "13px" }}
                                                        onClick={() => handleClaimTask(task.taskId)}
                                                        disabled={taskActionLoading}
                                                    >
                                                        <Check size={16} /> Claim Task
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Live Alert Feed */}
                        <div style={{ ...styles.mobileCard, marginTop: "16px" }} className="glass-panel">
                            <div style={styles.alertHeader}>
                                <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: "700" }}>
                                    <Bell size={16} color="var(--accent-primary)" /> Terminal Alerts
                                </span>
                                <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Last events</span>
                            </div>
                            <div style={styles.alertFeed}>
                                {notifications.map((n) => (
                                    <div key={n.id} style={styles.alertFeedItem}>
                                        <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                                            {n.type === "success" ? (
                                                <Check size={14} color="#10b981" />
                                            ) : n.type === "warning" ? (
                                                <AlertTriangle size={14} color="#f59e0b" />
                                            ) : n.type === "error" ? (
                                                <AlertCircle size={14} color="#ef4444" />
                                            ) : (
                                                <Package size={14} color="#3b82f6" />
                                            )}
                                            <div>
                                                <span style={{ fontSize: "12px", fontWeight: "600", color: "var(--text-primary)", display: "block" }}>{n.title}</span>
                                                <p style={{ margin: "2px 0 0 0", fontSize: "11px", color: "var(--text-secondary)" }}>{n.message}</p>
                                            </div>
                                        </div>
                                        <span style={styles.feedTime}>{n.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* 📷 TAB 2: SCAN STATION */}
                {activeTab === "SCANNER" && (
                    <div style={styles.tabContent} className="animate-fade-in">
                        <div style={styles.mobileCard} className="glass-panel">
                            <h4 style={styles.panelTitle}>
                                <ScanLine size={16} color="#10b981" /> Fulfillment Pick Station
                            </h4>

                            {currentTask && currentTask.type === "PICKING" && currentTask.status === "IN_PROGRESS" ? (
                                !orderDetails ? (
                                    <div style={styles.centeredLoader}>
                                        <div className="spinner"></div>
                                        <p style={{ marginTop: "12px", color: "var(--text-secondary)" }}>Loading order details...</p>
                                    </div>
                                ) : (
                                    (orderDetails.status === "PENDING" || orderDetails.status === "PICKING") ? (
                                        /* Step 1: Picking scan verification */
                                        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "12px" }}>
                                            {/* Camera Viewfinder */}
                                            {activeScanField && (activeScanField === "bin" || activeScanField === "product") && (
                                                <div style={styles.scannerViewport}>
                                                    <BarcodeScanner key={activeScanField} onStart={startCamera} onStop={stopCamera} />
                                                    <div style={styles.scanTargetOverlay}>
                                                        <div style={styles.scanTargetBox}>
                                                            <div style={styles.laserLine}></div>
                                                        </div>
                                                        <div style={styles.scanInstructionText}>
                                                            {activeScanField === "bin" ? "POSITION SCANNER OVER BIN BARCODE" : "POSITION SCANNER OVER SKU LABEL"}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Scan results and validation */}
                                            <form onSubmit={handleVerifyPick} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                                {orderDetails && (
                                                    <div style={styles.targetHelperText}>
                                                        <span style={{ color: "var(--text-secondary)" }}>Target Bin:</span>
                                                        <span style={{ fontWeight: "700", color: "#f59e0b", marginLeft: "4px" }}>
                                                            {orderDetails.items?.find(i => i.inventoryItemId === pickForm.selectedItemId)?.binCode || "No Active Bin"}
                                                        </span>
                                                        <span style={{ color: "var(--text-secondary)", marginLeft: "12px" }}>Target SKU:</span>
                                                        <span style={{ fontWeight: "700", color: "#3b82f6", marginLeft: "4px" }}>
                                                            {orderDetails.items?.find(i => i.inventoryItemId === pickForm.selectedItemId)?.sku || "No SKU"}
                                                        </span>
                                                    </div>
                                                )}

                                                <div style={styles.formGroup}>
                                                    <label style={styles.formLabel}>Scanned Bin Barcode</label>
                                                    <div style={{ display: "flex", gap: "6px" }}>
                                                        <input
                                                            type="text"
                                                            className="input-field"
                                                            placeholder="Awaiting Bin Scan..."
                                                            value={pickForm.scannedBinCode}
                                                            onChange={(e) => setPickForm({ ...pickForm, scannedBinCode: e.target.value })}
                                                            required
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn-secondary"
                                                            style={{ padding: "0 14px", display: "flex", alignItems: "center", gap: "4px", minWidth: "80px", justifyContent: "center" }}
                                                            onClick={() => setActiveScanField(activeScanField === "bin" ? null : "bin")}
                                                        >
                                                            <ScanLine size={16} />
                                                            {activeScanField === "bin" ? "Cancel" : "Scan"}
                                                        </button>
                                                        {pickForm.scannedBinCode && <span style={styles.inputOkBadge}><Check size={16} /></span>}
                                                    </div>
                                                </div>

                                                <div style={styles.formGroup}>
                                                    <label style={styles.formLabel}>Scanned Product SKU</label>
                                                    <div style={{ display: "flex", gap: "6px" }}>
                                                        <input
                                                            type="text"
                                                            className="input-field"
                                                            placeholder="Awaiting Product Scan..."
                                                            value={pickForm.scannedProductSku}
                                                            onChange={(e) => setPickForm({ ...pickForm, scannedProductSku: e.target.value })}
                                                            required
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn-secondary"
                                                            style={{ padding: "0 14px", display: "flex", alignItems: "center", gap: "4px", minWidth: "80px", justifyContent: "center" }}
                                                            onClick={() => setActiveScanField(activeScanField === "product" ? null : "product")}
                                                        >
                                                            <ScanLine size={16} />
                                                            {activeScanField === "product" ? "Cancel" : "Scan"}
                                                        </button>
                                                        {pickForm.scannedProductSku && <span style={styles.inputOkBadge}><Check size={16} /></span>}
                                                    </div>
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: "10px", marginTop: "8px" }}>
                                                    <div style={styles.formGroup}>
                                                        <label style={styles.formLabel}>Qty Picked</label>
                                                        <input
                                                            type="number"
                                                            className="input-field"
                                                            value={pickForm.quantity}
                                                            onChange={(e) => setPickForm({ ...pickForm, quantity: Number(e.target.value) })}
                                                            min="1"
                                                            required
                                                        />
                                                    </div>
                                                    <button
                                                        type="submit"
                                                        className="btn-primary"
                                                        style={{ height: "42px", marginTop: "20px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                                                        disabled={taskActionLoading || !pickForm.scannedBinCode || !pickForm.scannedProductSku}
                                                    >
                                                        <Send size={16} /> Commit Scan Pick
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                    ) : orderDetails.status === "PICKED" ? (
                                        /* Step 2: Packing state */
                                        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "12px", textAlign: "center", padding: "20px 0" }}>
                                            <div style={{ background: "rgba(139, 92, 246, 0.1)", border: "1px solid rgba(139, 92, 246, 0.2)", borderRadius: "50%", width: "72px", height: "72px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                                                <Package size={36} color="#c084fc" />
                                            </div>
                                            <h3 style={{ fontSize: "18px", fontWeight: "800", marginTop: "10px" }}>Step 2: Pack Order</h3>
                                            <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.5", maxWidth: "320px", margin: "0 auto" }}>
                                                All items in Order #{orderDetails.orderNumber} have been successfully verified and picked!
                                                Please pack the items securely in the shipping box.
                                            </p>
                                            <button
                                                className="btn-primary"
                                                style={{ ...styles.fullWidthBtn, background: "linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)", marginTop: "16px" }}
                                                onClick={handleConfirmPack}
                                                disabled={taskActionLoading}
                                            >
                                                {taskActionLoading ? "Processing..." : "Confirm & Mark as Packed"}
                                            </button>
                                        </div>
                                    ) : (orderDetails.status === "PACKED" && orderDetails.currentLocation === "Packed, Awaiting Staging") ? (
                                        /* Step 3: Move to shipping zone and scan zone bin code */
                                        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "12px" }}>
                                            <div style={{ textAlign: "center", padding: "10px 0" }}>
                                                <div style={{ background: "rgba(59, 130, 246, 0.1)", border: "1px solid rgba(59, 130, 246, 0.2)", borderRadius: "50%", width: "72px", height: "72px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                                                    <Shuffle size={36} color="#60a5fa" />
                                                </div>
                                                <h3 style={{ fontSize: "18px", fontWeight: "800", marginTop: "10px" }}>Step 3: Relocate to Shipping Zone</h3>
                                                <p style={{ color: "var(--text-secondary)", fontSize: "13px", margin: "6px auto 0 auto", maxWidth: "300px" }}>
                                                    Move the packed container to the shipping zone. Scan the destination shipping bin code to stage the order.
                                                </p>
                                            </div>

                                            {/* Camera Viewfinder */}
                                            {activeScanField === "shipping" && (
                                                <div style={styles.scannerViewport}>
                                                    <BarcodeScanner key="shipping-scanner" onStart={startCamera} onStop={stopCamera} />
                                                    <div style={styles.scanTargetOverlay}>
                                                        <div style={styles.scanTargetBox}>
                                                            <div style={styles.laserLine}></div>
                                                        </div>
                                                        <div style={styles.scanInstructionText}>
                                                            POSITION SCANNER OVER SHIPPING BIN BARCODE
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Manual entry / Submit scan */}
                                            <form onSubmit={(e) => {
                                                e.preventDefault();
                                                if (shippingBinCode.trim()) {
                                                    handleShippingScan(shippingBinCode.trim());
                                                }
                                            }} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                                <div style={styles.formGroup}>
                                                    <label style={styles.formLabel}>Scanned Shipping Bin Code</label>
                                                    <div style={{ display: "flex", gap: "8px" }}>
                                                        <input
                                                            type="text"
                                                            className="input-field"
                                                            placeholder="e.g. SHIP-A-01"
                                                            value={shippingBinCode}
                                                            onChange={(e) => setShippingBinCode(e.target.value)}
                                                            required
                                                        />
                                                        {shippingBinCode ? (
                                                            <button
                                                                type="submit"
                                                                className="btn-primary"
                                                                style={{ height: "42px", padding: "0 20px" }}
                                                                disabled={taskActionLoading}
                                                            >
                                                                Stage
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="btn-secondary"
                                                                style={{ height: "42px", padding: "0 16px", display: "flex", alignItems: "center", gap: "4px" }}
                                                                onClick={() => setActiveScanField(activeScanField === "shipping" ? null : "shipping")}
                                                            >
                                                                <ScanLine size={16} />
                                                                {activeScanField === "shipping" ? "Cancel" : "Scan"}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </form>
                                        </div>
                                    ) : (orderDetails.status === "PACKED" && orderDetails.currentLocation !== "Packed, Awaiting Staging") ? (
                                        /* Step 4: Dispatch/Ship order */
                                        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "12px", textAlign: "center", padding: "20px 0" }}>
                                            <div style={{ background: "rgba(16, 185, 129, 0.1)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "50%", width: "72px", height: "72px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                                                <CheckCircle size={36} color="#10b981" />
                                            </div>
                                            <h3 style={{ fontSize: "18px", fontWeight: "800", marginTop: "10px" }}>Step 4: Ready for Dispatch</h3>
                                            <div style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid var(--glass-border)", padding: "14px", borderRadius: "12px", margin: "8px 0" }}>
                                                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>STAGED LOCATION:</span>
                                                <span style={{ display: "block", fontSize: "18px", fontWeight: "800", color: "#60a5fa", fontFamily: "monospace", marginTop: "4px" }}>{orderDetails.currentLocation}</span>
                                            </div>
                                            <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.5" }}>
                                                Order #{orderDetails.orderNumber} is staged at the shipping bay. Click below once the carrier has loaded the parcel.
                                            </p>
                                            <button
                                                className="btn-primary"
                                                style={{ ...styles.fullWidthBtn, background: "linear-gradient(135deg, #10b981 0%, #059669 100%)", marginTop: "16px" }}
                                                onClick={handleConfirmShip}
                                                disabled={taskActionLoading}
                                            >
                                                {taskActionLoading ? "Processing..." : "Dispatch & Ship Order"}
                                            </button>
                                        </div>
                                    ) : orderDetails.status === "SHIPPED" ? (
                                        /* Step 5: Shipped success */
                                        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "12px", textAlign: "center", padding: "20px 0" }}>
                                            <div style={{ background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.3)", borderRadius: "50%", width: "76px", height: "76px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto", boxShadow: "0 0 20px rgba(16, 185, 129, 0.2)" }}>
                                                <Check size={40} color="#34d399" />
                                            </div>
                                            <h3 style={{ fontSize: "18px", fontWeight: "800", marginTop: "10px", color: "#34d399" }}>Order Shipped</h3>
                                            <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.5" }}>
                                                Order #{orderDetails.orderNumber} is fully dispatched and out of the warehouse.
                                                Complete your active task to mark this operations unit as resolved.
                                            </p>
                                            <button
                                                className="btn-secondary"
                                                style={{ ...styles.fullWidthBtn, color: "var(--success)", borderColor: "rgba(16, 185, 129, 0.4)", marginTop: "16px" }}
                                                onClick={handleCompleteTask}
                                                disabled={taskActionLoading}
                                            >
                                                <CheckCircle size={18} /> Complete Active Task
                                            </button>
                                        </div>
                                    ) : (
                                        <div style={styles.standbyView}>
                                            <Activity size={48} color="var(--text-secondary)" />
                                            <p style={{ marginTop: "16px" }}>Order Status: {orderDetails.status}</p>
                                        </div>
                                    )
                                )
                            ) : currentTask && currentTask.type === "PUTAWAY" && currentTask.status === "IN_PROGRESS" ? (
                                <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "12px" }}>

                                    {/* 📦 Checklist of Purchase Order items */}
                                    {orderDetails && (
                                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                            <span style={{ fontSize: "11px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px" }}>Purchase Order Items:</span>
                                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                                {orderDetails.items?.map((item) => (
                                                    <div
                                                        key={item.sku}
                                                        style={{
                                                            padding: "10px 12px",
                                                            borderRadius: "10px",
                                                            border: "1px solid var(--glass-border)",
                                                            background: "rgba(255, 255, 255, 0.02)",
                                                            display: "flex",
                                                            justifyContent: "space-between",
                                                            alignItems: "center"
                                                        }}
                                                    >
                                                        <div style={{ flex: 1, paddingRight: "8px" }}>
                                                            <span style={{ fontWeight: "700", fontSize: "13px", display: "block" }}>{item.productName}</span>
                                                            <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>SKU: {item.sku} (Qty: {item.quantity})</span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            className="btn-primary"
                                                            style={{ padding: "6px 12px", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", height: "auto" }}
                                                            onClick={() => {
                                                                setBarcodeSku(item.sku);
                                                                setBarcodeProduct(item);
                                                                setBarcodeSourceType("CHECKLIST");
                                                                setActiveTab("BARCODES");
                                                                handleGenerateBarcode(item.sku);
                                                            }}
                                                        >
                                                            <Printer size={12} /> Print
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                </div>
                            ) : (
                                <div style={styles.standbyView}>
                                    <AlertTriangle size={48} color="var(--warning)" />
                                    <h3 style={{ fontSize: "18px", fontWeight: "700", marginTop: "16px" }}>Scan Station Locked</h3>
                                    <p style={{ fontSize: "14px", color: "var(--text-secondary)", maxWidth: "250px", margin: "8px auto 0 auto", lineHeight: "1.5" }}>
                                        Please start an assigned **PICKING** task from the Task channel first to enable scan verification.
                                    </p>
                                    <button className="btn-secondary" style={{ marginTop: "20px" }} onClick={() => setActiveTab("TASK")}>
                                        View Task Channel
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}



                {/* 📋 TAB 4: BARCODE HUB */}
                {activeTab === "BARCODES" && (
                    <div style={styles.tabContent} className="animate-fade-in">
                        <div style={styles.mobileCard} className="glass-panel">
                            <h4 style={styles.panelTitle}>
                                <Barcode size={16} color="var(--accent-primary)" /> {barcodeSourceType === "CHECKLIST" ? "Procurement Barcode Label" : "Barcode Generator Hub"}
                            </h4>

                            <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "16px" }}>
                                {barcodeSourceType === "CHECKLIST" ? (
                                    /* Product Details Card */
                                    <div style={styles.checklistProductCard}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                            <div>
                                                <span style={styles.checklistProductTitle}>
                                                    {barcodeProduct?.productName || "Product Label"}
                                                </span>
                                                <span style={styles.checklistProductSku}>
                                                    SKU: {barcodeProduct?.sku}
                                                </span>
                                            </div>
                                            <span style={styles.checklistProductQty}>
                                                Qty: {barcodeProduct?.quantity || 0}
                                            </span>
                                        </div>
                                        <div style={{ marginTop: "10px", fontSize: "11px", color: "#94a3b8" }}>
                                            Ready for inbound putaway labeling. Verify quantity before printing.
                                        </div>
                                    </div>
                                ) : (
                                    /* Manual Input Form */
                                    <div style={styles.formGroup}>
                                        <label style={styles.formLabel}>Product SKU Code</label>
                                        <div style={{ display: "flex", gap: "8px" }}>
                                            <input
                                                type="text"
                                                className="input-field"
                                                placeholder="Enter SKU (e.g. APP-IP17-256-BLK)"
                                                value={barcodeSku}
                                                onChange={(e) => setBarcodeSku(e.target.value)}
                                            />
                                            <button
                                                className="btn-primary"
                                                style={{ height: "42px", display: "flex", alignItems: "center", padding: "0 16px" }}
                                                onClick={() => handleGenerateBarcode()}
                                                disabled={barcodeLoading}
                                            >
                                                Generate
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {barcodeLoading ? (
                                    <div style={styles.barcodeWrapper}>
                                        <div className="spinner"></div>
                                        <span style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "8px" }}>Generating label...</span>
                                    </div>
                                ) : barcodeUrl ? (
                                    <div style={styles.barcodeWrapper} className="glass-panel animate-fade-in">
                                        <span style={styles.barcodeLabelText}>SKU: {barcodeSku}</span>
                                        <img src={barcodeUrl} alt={`Barcode ${barcodeSku}`} style={styles.barcodeImg} />
                                        <div style={styles.barcodeActions}>
                                            <button className="btn-secondary" style={styles.actionBtnIcon} onClick={handlePrintBarcode}>
                                                <Printer size={16} /> Print Label
                                            </button>
                                            <a href={barcodeUrl} download={`barcode_${barcodeSku}.png`} style={{ textDecoration: "none", flex: 1 }}>
                                                <button className="btn-primary" style={{ ...styles.actionBtnIcon, width: "100%" }}>
                                                    <Download size={16} /> Save Image
                                                </button>
                                            </a>
                                        </div>
                                    </div>
                                ) : null}

                                {barcodeSourceType === "CHECKLIST" && (
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ marginTop: "10px", width: "100%" }}
                                        onClick={() => {
                                            setBarcodeSourceType("MANUAL");
                                            setBarcodeProduct(null);
                                            setBarcodeSku("");
                                            setBarcodeUrl("");
                                        }}
                                    >
                                        Back to Manual Generator
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </div>

            {/* Bottom Mobile Tab Navigation Bar */}
            <div style={styles.bottomNav}>
                <button
                    style={{ ...styles.navTab, color: activeTab === "TASK" ? "var(--accent-primary)" : "var(--text-secondary)" }}
                    onClick={() => setActiveTab("TASK")}
                >
                    <ClipboardList size={22} />
                    <span style={styles.tabText}>Active Task</span>
                </button>

                <button
                    style={{ ...styles.navTab, color: activeTab === "SCANNER" ? "var(--accent-primary)" : "var(--text-secondary)" }}
                    onClick={() => setActiveTab("SCANNER")}
                >
                    <ScanLine size={22} />
                    <span style={styles.tabText}>Scan Station</span>
                </button>



                <button
                    style={{ ...styles.navTab, color: activeTab === "BARCODES" ? "var(--accent-primary)" : "var(--text-secondary)" }}
                    onClick={() => {
                        setBarcodeSourceType("MANUAL");
                        setBarcodeProduct(null);
                        setActiveTab("BARCODES");
                    }}
                >
                    <Barcode size={22} />
                    <span style={styles.tabText}>Barcodes</span>
                </button>
            </div>

            <Snackbar {...snackbar} onClose={() => setSnackbar({ ...snackbar, open: false })} />
        </div>
    );
}

// Styling system scoped for native mobile layout aesthetics
const styles = {
    appViewport: {
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 100px)", // respect the header height
        width: "100%",
        background: "#090d16",
        color: "#f8fafc",
        position: "relative",
        boxSizing: "border-box",
        overflow: "hidden"
    },

    topBar: {
        height: "56px",
        background: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        flexShrink: 0
    },

    topBarLeft: {
        display: "flex",
        alignItems: "center",
        gap: "8px"
    },

    topBarTitle: {
        fontWeight: "800",
        fontSize: "15px",
        letterSpacing: "0.5px"
    },

    topBarRight: {
        display: "flex",
        alignItems: "center",
        gap: "10px"
    },

    soundToggle: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: "6px",
        display: "flex",
        alignItems: "center"
    },

    statusBadge: {
        fontSize: "10px",
        fontWeight: "900",
        padding: "2px 8px",
        borderRadius: "20px",
        border: "1px solid",
        letterSpacing: "0.5px"
    },

    refreshBtn: {
        background: "rgba(255, 255, 255, 0.05)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: "50%",
        width: "28px",
        height: "28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        color: "#94a3b8"
    },

    mainScrollable: {
        flex: 1,
        overflowY: "auto",
        padding: "16px",
        boxSizing: "border-box",
        paddingBottom: "80px" // ensure bottom Nav doesn't block content
    },

    tabContent: {
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        maxWidth: "480px",
        margin: "0 auto"
    },

    mobileCard: {
        padding: "18px",
        borderRadius: "20px",
        background: "rgba(30, 41, 59, 0.65)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.25)"
    },

    panelTitle: {
        margin: 0,
        fontSize: "15px",
        fontWeight: "800",
        color: "#f8fafc",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        paddingBottom: "12px",
        letterSpacing: "0.5px"
    },

    cardHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
        paddingBottom: "10px",
        marginBottom: "12px"
    },

    cardTitle: {
        fontWeight: "800",
        fontSize: "14px"
    },

    priorityLabel: {
        fontSize: "10px",
        fontWeight: "900",
        padding: "2px 8px",
        borderRadius: "8px",
        border: "1px solid"
    },

    infoFields: {
        display: "flex",
        flexDirection: "column",
        gap: "12px"
    },

    infoRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: "13px"
    },

    infoLabel: {
        color: "#94a3b8",
        fontWeight: "500"
    },

    infoValue: {
        color: "#f8fafc"
    },

    infoValueMonospace: {
        fontFamily: "monospace",
        background: "rgba(255, 255, 255, 0.05)",
        padding: "2px 6px",
        borderRadius: "4px",
        fontSize: "12px",
        border: "1px solid rgba(255, 255, 255, 0.08)"
    },

    infoValueHighlight: {
        fontWeight: "700",
        color: "#fbbf24",
        background: "rgba(245, 158, 11, 0.15)",
        padding: "2px 8px",
        borderRadius: "6px",
        border: "1px solid rgba(245, 158, 11, 0.3)"
    },

    infoValueHighlightGreen: {
        fontWeight: "700",
        color: "#34d399",
        background: "rgba(16, 185, 129, 0.15)",
        padding: "2px 8px",
        borderRadius: "6px",
        border: "1px solid rgba(16, 185, 129, 0.3)"
    },

    notesBlock: {
        padding: "10px 12px",
        borderRadius: "10px",
        background: "rgba(245, 158, 11, 0.06)",
        border: "1px solid rgba(245, 158, 11, 0.15)"
    },

    fullWidthBtn: {
        width: "100%",
        padding: "13px",
        borderRadius: "12px",
        fontWeight: "700",
        fontSize: "14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        cursor: "pointer",
        transition: "transform 0.15s ease, opacity 0.15s"
    },

    checklistFeed: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        maxHeight: "220px",
        overflowY: "auto"
    },

    checklistItem: {
        padding: "10px 12px",
        borderRadius: "10px",
        border: "1px solid",
        transition: "all 0.2s"
    },

    standbyView: {
        padding: "48px 16px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center"
    },

    standbyViewEmpty: {
        padding: "24px 16px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center"
    },

    queueList: {
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        maxHeight: "320px",
        overflowY: "auto"
    },

    queueItem: {
        padding: "14px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.4)",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        display: "flex",
        flexDirection: "column",
        gap: "6px"
    },

    inlineRefreshBtn: {
        background: "rgba(255, 255, 255, 0.05)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: "50%",
        width: "24px",
        height: "24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        color: "#94a3b8"
    },

    priorityLabelInline: {
        fontSize: "9px",
        fontWeight: "900",
        padding: "1px 6px",
        borderRadius: "6px",
        border: "1px solid"
    },

    alertHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        paddingBottom: "10px",
        marginBottom: "10px"
    },

    alertFeed: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        maxHeight: "150px",
        overflowY: "auto"
    },

    alertFeedItem: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        padding: "8px 10px",
        background: "rgba(255, 255, 255, 0.02)",
        borderRadius: "8px",
        border: "1px solid rgba(255, 255, 255, 0.04)"
    },

    feedTime: {
        fontSize: "9px",
        color: "#64748b",
        whiteSpace: "nowrap"
    },

    centeredLoader: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 0"
    },

    scannerViewport: {
        height: "200px",
        borderRadius: "16px",
        overflow: "hidden",
        position: "relative",
        background: "#020617",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        boxShadow: "inset 0 4px 20px rgba(0,0,0,0.8)"
    },

    secureContextWarning: {
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "rgba(15, 23, 42, 0.95)",
        zIndex: 10,
        padding: "16px",
        boxSizing: "border-box"
    },

    insecureCaptureContainer: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "30px 16px",
        background: "rgba(15, 23, 42, 0.4)",
        border: "1px dashed rgba(255, 255, 255, 0.15)",
        borderRadius: "16px",
        textAlign: "center"
    },

    insecureIconCircle: {
        width: "64px",
        height: "64px",
        borderRadius: "50%",
        background: "rgba(59, 130, 246, 0.1)",
        border: "1px solid rgba(59, 130, 246, 0.25)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "8px"
    },

    captureBtnLabel: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "10px 20px",
        fontSize: "14px",
        fontWeight: "700",
        borderRadius: "10px",
        cursor: "pointer",
        transition: "all 0.15s",
        marginTop: "8px"
    },

    cameraVideo: {
        width: "100%",
        height: "100%",
        objectFit: "cover"
    },

    scanTargetOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 5
    },

    scanTargetBox: {
        width: "220px",
        height: "110px",
        border: "2px solid #10b981",
        borderRadius: "12px",
        position: "relative",
        background: "rgba(16, 185, 129, 0.05)",
        boxShadow: "0 0 20px rgba(16, 185, 129, 0.3)"
    },

    laserLine: {
        position: "absolute",
        left: 0,
        right: 0,
        height: "2px",
        background: "#ef4444",
        boxShadow: "0 0 10px #ef4444",
        animation: "scanner-laser 2s linear infinite"
    },

    scanInstructionText: {
        color: "#10b981",
        fontSize: "9px",
        fontWeight: "900",
        letterSpacing: "1px",
        marginTop: "12px",
        textShadow: "0 2px 4px rgba(0,0,0,0.8)"
    },

    simulatorOverlays: {
        position: "absolute",
        top: "10px",
        left: "10px",
        right: "10px",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        zIndex: 10
    },

    simScanBtn: {
        width: "100%",
        padding: "8px 10px",
        borderRadius: "8px",
        background: "rgba(59, 130, 246, 0.85)",
        border: "1px solid rgba(255, 255, 255, 0.15)",
        color: "#fff",
        fontSize: "12px",
        fontWeight: "700",
        cursor: "pointer",
        backdropFilter: "blur(4px)",
        textAlign: "center"
    },

    targetHelperText: {
        fontSize: "12px",
        padding: "8px 12px",
        background: "rgba(255, 255, 255, 0.03)",
        borderRadius: "8px",
        border: "1px solid rgba(255, 255, 255, 0.05)"
    },

    formGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "4px"
    },

    formLabel: {
        fontSize: "11px",
        color: "#94a3b8",
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: "0.5px"
    },

    inputOkBadge: {
        width: "42px",
        height: "42px",
        borderRadius: "10px",
        background: "rgba(16, 185, 129, 0.15)",
        border: "1px solid rgba(16, 185, 129, 0.3)",
        color: "#34d399",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0
    },

    barcodeWrapper: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "20px",
        borderRadius: "16px",
        background: "rgba(0, 0, 0, 0.2)",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        marginTop: "10px"
    },

    barcodeLabelText: {
        fontSize: "14px",
        fontWeight: "800",
        marginBottom: "12px",
        letterSpacing: "0.5px"
    },

    barcodeImg: {
        background: "#fff",
        padding: "16px",
        borderRadius: "8px",
        width: "240px",
        height: "auto",
        display: "block",
        imageRendering: "pixelated"
    },

    barcodeActions: {
        display: "flex",
        gap: "10px",
        marginTop: "16px",
        width: "100%"
    },

    actionBtnIcon: {
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px",
        padding: "8px 12px",
        fontSize: "12px",
        fontWeight: "700"
    },

    quickProductGrid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "8px"
    },

    quickProductItem: {
        padding: "10px",
        borderRadius: "10px",
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.05)",
        cursor: "pointer",
        transition: "all 0.15s"
    },

    checklistProductCard: {
        padding: "16px",
        borderRadius: "14px",
        background: "rgba(59, 130, 246, 0.08)",
        border: "1px solid rgba(59, 130, 246, 0.2)",
        display: "flex",
        flexDirection: "column",
        gap: "6px"
    },

    checklistProductTitle: {
        fontSize: "15px",
        fontWeight: "800",
        color: "#fff",
        display: "block"
    },

    checklistProductSku: {
        fontSize: "12px",
        color: "#94a3b8",
        display: "block",
        marginTop: "2px"
    },

    checklistProductQty: {
        fontSize: "14px",
        fontWeight: "900",
        color: "var(--accent-primary)",
        background: "rgba(59, 130, 246, 0.15)",
        padding: "4px 10px",
        borderRadius: "8px",
        border: "1px solid rgba(59, 130, 246, 0.25)"
    },

    bottomNav: {
        height: "64px",
        background: "rgba(15, 23, 42, 0.95)",
        backdropFilter: "blur(16px)",
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "space-around",
        alignItems: "center",
        zIndex: 100
    },

    navTab: {
        background: "none",
        border: "none",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "4px",
        flex: 1,
        padding: "4px 0",
        transition: "color 0.2s"
    },

    tabText: {
        fontSize: "10px",
        fontWeight: "700",
        letterSpacing: "0.3px"
    }
};

// Add laser animation keyframes programmatically
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes scanner-laser {
            0% { top: 0%; }
            50% { top: 98%; }
            100% { top: 0%; }
        }
        .animate-spin {
            animation: spin 1.2s linear infinite;
        }
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
        @keyframes pulse {
            0% { opacity: 0.5; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.06); }
            100% { opacity: 0.5; transform: scale(1); }
        }
    `;
    document.head.appendChild(style);
}
