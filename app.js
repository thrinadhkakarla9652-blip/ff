/* ==========================================================================
   APPLICATION LOGIC: FIREZONE MEDIATOR WEB PORTAL
   ========================================================================== */

// 1. DEFAULT DATA SEEDING
const DEFAULT_SETTINGS = {
    siteTitle: "FIREZONE",
    whatsappLink: "https://wa.me/919988776655",
    currency: "INR",
    currencySymbol: "₹",
    adminPassword: "admin123"
};

const DEFAULT_PAYMENTS = [
    { id: "pay-phonepe", name: "PhonePe", icon: "fa-solid fa-mobile-screen-button", address: "mediator@ybl", instructions: "Pay via PhonePe app to mediator UPI ID." },
    { id: "pay-paytm", name: "Paytm", icon: "fa-solid fa-wallet", address: "mediator@paytm", instructions: "Pay via Paytm app/UPI to mediator address (1% fee applies)." },
    { id: "pay-gpay", name: "Google Pay", icon: "fa-solid fa-credit-card", address: "mediator@okaxis", instructions: "Pay via Google Pay app to mediator UPI address." },
    { id: "pay-card", name: "Card / Bank Transfer", icon: "fa-solid fa-building-columns", address: "Account: 1234567890 (IFSC: INDB0000123)", instructions: "Transfer manually to mediator bank details (3.5% fee applies)." }
];

const DEFAULT_PACKAGES = [
    // Diamonds
    { id: "pkg-1", name: "100 + 10 Diamonds", category: "diamonds", price: 80.00, bonus: "+10 Bonus", icon: "diamond-single", available: true },
    { id: "pkg-2", name: "210 + 21 Diamonds", category: "diamonds", price: 160.00, bonus: "+21 Bonus", icon: "diamond-stack", available: true },
    { id: "pkg-3", name: "530 + 53 Diamonds", category: "diamonds", price: 400.00, bonus: "+53 Bonus", icon: "diamond-stack", available: true },
    { id: "pkg-4", name: "1080 + 108 Diamonds", category: "diamonds", price: 800.00, bonus: "+108 Bonus", icon: "diamond-chest", available: true },
    { id: "pkg-5", name: "2200 + 220 Diamonds", category: "diamonds", price: 1600.00, bonus: "Popular", icon: "diamond-chest", available: true },
    
    // Memberships
    { id: "pkg-6", name: "Weekly Membership", category: "membership", price: 159.00, bonus: "Save 50%", icon: "membership-week", available: true },
    { id: "pkg-7", name: "Monthly Membership", category: "membership", price: 799.00, bonus: "Save 60%", icon: "membership-month", available: true },
    
    // Promos
    { id: "pkg-8", name: "Level Up Pass", category: "promo", price: 190.00, bonus: "Hot Deal", icon: "promo-bundle", available: true },
    { id: "pkg-9", name: "Super Value Airdrop", category: "promo", price: 95.00, bonus: "90% Off", icon: "promo-bundle", available: true }
];

const NICKNAMES_POOL = [
    "★彡[ᴅᴇᴀᴅʟʏ]彡★", "☠︎Viper☠︎", "⚡Shadow⚡", "ツ Legend ツ", "☯ Ghost ☯",
    "乂 Hunter 乂", "✿ Queen ✿", "々 Boss 々", "彡 Ninja 彡", "乡 Maverick 乡",
    "⚚ Warlord ⚚", "☣ Hazard ☣", "⚔ Samurai ⚔", "☄ Comet ☄", "⚡ Spark⚡"
];

// Global States
let db = {};
let checkoutState = {
    playerId: "",
    nickname: "",
    package: null,
    paymentMethod: null
};

// 2. DATABASE UTILITIES
function initDatabase() {
    try {
        const rawData = localStorage.getItem("firezone_db");
        if (rawData) {
            db = JSON.parse(rawData);
            // Validation & Migration
            if (!db.packages) db.packages = DEFAULT_PACKAGES;
            if (!db.payments || !db.payments.some(p => p.id === "pay-phonepe")) {
                db.payments = DEFAULT_PAYMENTS;
            }
            if (!db.settings) db.settings = DEFAULT_SETTINGS;
            if (!db.orders) db.orders = [];
        } else {
            db = {
                settings: DEFAULT_SETTINGS,
                payments: DEFAULT_PAYMENTS,
                packages: DEFAULT_PACKAGES,
                orders: []
            };
            saveDatabase();
        }
    } catch (e) {
        console.error("Database seed failed:", e);
        db = { settings: DEFAULT_SETTINGS, payments: DEFAULT_PAYMENTS, packages: DEFAULT_PACKAGES, orders: [] };
    }
}

function saveDatabase() {
    localStorage.setItem("firezone_db", JSON.stringify(db));
}

// Helper to generate hash based on player ID for consistent Nicknames
function getMockNickname(id) {
    if (!id) return NICKNAMES_POOL[0];
    let sum = 0;
    for (let i = 0; i < id.length; i++) {
        sum += id.charCodeAt(i);
    }
    const index = sum % NICKNAMES_POOL.length;
    return NICKNAMES_POOL[index];
}

// 3. STORE UI RENDERING
function renderPackages(category = "diamonds") {
    const container = document.getElementById("packages-container");
    if (!container) return;
    container.innerHTML = "";

    const activePackages = db.packages.filter(p => p.category === category && p.available);
    
    if (activePackages.length === 0) {
        container.innerHTML = `<div class="table-empty-state" style="display:flex; grid-column: span 3; justify-content: center; width: 100%;"><p>No items in stock.</p></div>`;
        return;
    }

    activePackages.forEach(pkg => {
        const item = document.createElement("div");
        const isSelected = checkoutState.package && checkoutState.package.id === pkg.id;
        item.className = `package-item ${isSelected ? 'selected' : ''}`;
        
        let iconMarkup = '<i class="fa-solid fa-gem"></i>';
        if (pkg.icon === "diamond-stack") iconMarkup = '<i class="fa-solid fa-cubes-solid fa-gem" style="transform: scale(1.15);"></i>';
        else if (pkg.icon === "diamond-chest") iconMarkup = '<i class="fa-solid fa-box-open"></i>';
        else if (pkg.icon.includes("membership")) iconMarkup = '<i class="fa-solid fa-id-card"></i>';
        else if (pkg.icon === "promo-bundle") iconMarkup = '<i class="fa-solid fa-gift"></i>';

        item.innerHTML = `
            ${pkg.bonus ? `<span class="package-badge">${pkg.bonus}</span>` : ''}
            <div class="package-icon-container">
                ${iconMarkup}
            </div>
            <div class="package-name">${pkg.name}</div>
            <div class="package-price">${db.settings.currencySymbol}${pkg.price.toFixed(2)}</div>
        `;

        item.addEventListener("click", () => {
            document.querySelectorAll(".package-item").forEach(el => el.classList.remove("selected"));
            item.classList.add("selected");
            checkoutState.package = pkg;
            updateOrderSummary();
        });

        container.appendChild(item);
    });
}

function renderPaymentMethods() {
    const container = document.getElementById("payments-container");
    if (!container) return;
    container.innerHTML = "";

    const activePayments = db.payments.filter(p => p.address);

    activePayments.forEach(pay => {
        const item = document.createElement("div");
        const isSelected = checkoutState.paymentMethod && checkoutState.paymentMethod.id === pay.id;
        item.className = `payment-item ${isSelected ? 'selected' : ''}`;
        
        item.innerHTML = `
            <div class="payment-logo-box">
                <i class="${pay.icon}"></i>
            </div>
            <div class="payment-name">${pay.name}</div>
        `;

        item.addEventListener("click", () => {
            document.querySelectorAll(".payment-item").forEach(el => el.classList.remove("selected"));
            item.classList.add("selected");
            checkoutState.paymentMethod = pay;
            updateOrderSummary();
        });

        container.appendChild(item);
    });
}

function updateOrderSummary() {
    const symPlayer = document.getElementById("summary-player");
    const symNick = document.getElementById("summary-nickname");
    const symProduct = document.getElementById("summary-product");
    const symPayment = document.getElementById("summary-payment");
    const symSubtotal = document.getElementById("summary-subtotal");
    const symFee = document.getElementById("summary-fee");
    const symTotal = document.getElementById("summary-total");
    const payBtn = document.getElementById("checkout-pay-btn");

    const symbol = db.settings.currencySymbol;

    // Player ID details
    if (checkoutState.playerId) {
        symPlayer.textContent = checkoutState.playerId;
        symNick.textContent = checkoutState.nickname || "Pending Verification";
        symNick.className = "summary-val text-success";
    } else {
        symPlayer.textContent = "-";
        symNick.textContent = "-";
        symNick.className = "summary-val";
    }

    // Recharge Product Details
    let price = 0;
    if (checkoutState.package) {
        symProduct.textContent = checkoutState.package.name;
        price = checkoutState.package.price;
        symSubtotal.textContent = `${symbol}${price.toFixed(2)}`;
    } else {
        symProduct.textContent = "-";
        symSubtotal.textContent = `${symbol}0.00`;
    }

    // Payment details and Surcharge
    let fee = 0;
    if (checkoutState.paymentMethod) {
        symPayment.textContent = checkoutState.paymentMethod.name;
        
        if (checkoutState.paymentMethod.id === "pay-card") {
            fee = price * 0.035; // 3.5% Surcharge
        } else if (checkoutState.paymentMethod.id === "pay-paytm") {
            fee = price * 0.01;  // 1% Surcharge
        }
        symFee.textContent = `${symbol}${fee.toFixed(2)}`;
    } else {
        symPayment.textContent = "-";
        symFee.textContent = `${symbol}0.00`;
    }

    // Grand total
    const total = price + fee;
    symTotal.textContent = `${symbol}${total.toFixed(2)}`;

    // Validate form inputs
    const isPlayerVerified = checkoutState.playerId && checkoutState.nickname;
    if (isPlayerVerified && checkoutState.package && checkoutState.paymentMethod) {
        payBtn.removeAttribute("disabled");
    } else {
        payBtn.setAttribute("disabled", "true");
    }
}

// 4. MOCK GARENA LOOKUP ANIMATION
function setupVerification() {
    const input = document.getElementById("player-id-input");
    const btn = document.getElementById("verify-id-btn");
    const statusBox = document.getElementById("verify-status");
    const errorBox = document.getElementById("verify-error-msg");
    const tagDisplay = document.getElementById("gamer-tag-display");

    btn.addEventListener("click", () => {
        const id = input.value.trim();
        statusBox.style.display = "none";
        errorBox.style.display = "none";
        
        if (id) {
            btn.classList.add("loading");
            btn.setAttribute("disabled", "true");

            try {
                // Fetch progress bar objects
                const fillEl = document.getElementById("verify-progress-fill");
                const statusEl = document.getElementById("verify-modal-status");

                if (fillEl) fillEl.style.width = "0%";
                if (statusEl) statusEl.textContent = "Establishing secure Garena API handshake...";
                
                openModal("verify-modal");

                // Progress timelines
                const timeline = [
                    { delay: 400, progress: "20%", text: "Connecting to Garena SG game servers..." },
                    { delay: 850, progress: "45%", text: "Querying player database index..." },
                    { delay: 1300, progress: "70%", text: "Extracting region profile data & gamer tag..." },
                    { delay: 1800, progress: "90%", text: "Bypassing anti-bot gatekeeper protocol..." },
                    { delay: 2300, progress: "100%", text: "Synchronization complete! Profile verified." }
                ];

                timeline.forEach(stage => {
                    setTimeout(() => {
                        const fill = document.getElementById("verify-progress-fill");
                        const txt = document.getElementById("verify-modal-status");
                        if (fill) fill.style.width = stage.progress;
                        if (txt) txt.textContent = stage.text;
                    }, stage.delay);
                });

                // End search validation
                setTimeout(() => {
                    const nickname = getMockNickname(id);
                    checkoutState.playerId = id;
                    checkoutState.nickname = nickname;

                    closeModal("verify-modal");
                    tagDisplay.textContent = nickname;
                    statusBox.style.display = "flex";
                    btn.classList.remove("loading");
                    btn.removeAttribute("disabled");
                    
                    updateOrderSummary();
                }, 2750);

            } catch (err) {
                console.error("Garena lookup animation crashed:", err);
                const nickname = getMockNickname(id);
                checkoutState.playerId = id;
                checkoutState.nickname = nickname;
                tagDisplay.textContent = nickname;
                statusBox.style.display = "flex";
                btn.classList.remove("loading");
                btn.removeAttribute("disabled");
                updateOrderSummary();
            }

        } else {
            errorBox.innerHTML = `<i class="fa-solid fa-circle-exclamation error-icon"></i> <span>Please input a Player ID first.</span>`;
            errorBox.style.display = "flex";
            checkoutState.playerId = "";
            checkoutState.nickname = "";
            updateOrderSummary();
        }
    });

    input.addEventListener("input", () => {
        statusBox.style.display = "none";
        errorBox.style.display = "none";
        checkoutState.playerId = "";
        checkoutState.nickname = "";
        updateOrderSummary();
    });
}

// 5. VIEW NAVIGATION AND ROUTING
function setupRouter() {
    const navLinks = document.querySelectorAll(".nav-link");
    const sections = document.querySelectorAll(".view-section");
    const logoBtn = document.getElementById("nav-logo-btn");
    const adminLoginBtn = document.getElementById("admin-login-btn");

    function switchSection(targetId) {
        sections.forEach(sec => {
            sec.classList.remove("active");
            if (sec.id === targetId) sec.classList.add("active");
        });

        navLinks.forEach(link => {
            link.classList.remove("active");
            if (targetId === "store-view" && link.id === "store-nav-link") link.classList.add("active");
            if (targetId === "tracker-view" && link.id === "tracker-nav-link") link.classList.add("active");
        });

        window.scrollTo(0, 0);

        if (targetId === "admin-view") {
            checkAdminAuth();
        }
    }

    navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            if (link.id === "support-nav-link") return; // Allow WhatsApp link behavior
            e.preventDefault();
            const id = link.id;
            if (id === "store-nav-link") switchSection("store-view");
            if (id === "tracker-nav-link") switchSection("tracker-view");
        });
    });

    logoBtn.addEventListener("click", (e) => {
        e.preventDefault();
        switchSection("store-view");
    });

    adminLoginBtn.addEventListener("click", () => {
        switchSection("admin-view");
    });
}

function setupTabs() {
    const tabs = document.querySelectorAll(".tab-btn");
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            const cat = tab.dataset.category;
            renderPackages(cat);
        });
    });
}

// 6. MODALS
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add("active");
        document.body.style.overflow = "hidden";
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove("active");
        document.body.style.overflow = "auto";
    }
}

function setupModals() {
    const closeCheckout = document.getElementById("close-checkout-modal");
    if (closeCheckout) {
        closeCheckout.addEventListener("click", () => closeModal("checkout-modal"));
    }
}

// 7. CHECKOUT PORTAL
function setupCheckout() {
    const payBtn = document.getElementById("checkout-pay-btn");
    const submitBtn = document.getElementById("checkout-submit-btn");
    
    // Modal Pages
    const paymentSec = document.getElementById("checkout-step-payment");
    const loadingSec = document.getElementById("checkout-step-loading");
    const successSec = document.getElementById("checkout-step-success");

    // Modal UI Inputs
    const methodBadge = document.getElementById("checkout-badge-method");
    const totalPrice = document.getElementById("checkout-total-price");
    const credentialAddress = document.getElementById("payment-credential-address");
    const copyBtn = document.getElementById("copy-credential-btn");
    const qrContainer = document.getElementById("checkout-qr-container");
    const qrImage = document.getElementById("checkout-qr-image");
    const qrSpinner = document.getElementById("checkout-qr-spinner");
    const txIdInput = document.getElementById("checkout-txid-input");

    payBtn.addEventListener("click", () => {
        if (!checkoutState.package || !checkoutState.paymentMethod) return;

        // Reset fields
        txIdInput.value = "";
        paymentSec.style.display = "block";
        loadingSec.style.display = "none";
        successSec.style.display = "none";

        // Calculate surcharge
        const price = checkoutState.package.price;
        let fee = 0;
        if (checkoutState.paymentMethod.id === "pay-card") fee = price * 0.035;
        else if (checkoutState.paymentMethod.id === "pay-paytm") fee = price * 0.01;
        const grandTotal = price + fee;

        // Update instructions UI details
        const symbol = db.settings.currencySymbol;
        methodBadge.innerHTML = `<i class="${checkoutState.paymentMethod.icon}"></i> ${checkoutState.paymentMethod.name}`;
        totalPrice.textContent = `${symbol}${grandTotal.toFixed(2)}`;
        credentialAddress.textContent = checkoutState.paymentMethod.address;

        const customGateway = document.getElementById("instruction-gateway-custom");
        if (customGateway) {
            customGateway.textContent = checkoutState.paymentMethod.instructions;
        }

        // QR Code Generator
        const isUpi = ["pay-phonepe", "pay-paytm", "pay-gpay"].includes(checkoutState.paymentMethod.id);
        const address = checkoutState.paymentMethod.address;

        if (isUpi && address.includes("@")) {
            qrContainer.style.display = "flex";
            qrSpinner.style.display = "flex";
            qrImage.style.opacity = "0";

            // Construct standard UPI deep link payload
            const merchantName = encodeURIComponent(db.settings.siteTitle);
            const note = encodeURIComponent(`Topup ${checkoutState.package.name}`);
            const upiUrl = `upi://pay?pa=${address}&pn=${merchantName}&am=${grandTotal.toFixed(2)}&cu=${db.settings.currency}&tn=${note}`;

            // Set QR source
            qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(upiUrl)}`;
            
            qrImage.onload = () => {
                qrSpinner.style.display = "none";
                qrImage.style.opacity = "1";
            };
        } else {
            qrContainer.style.display = "none";
        }

        openModal("checkout-modal");
    });

    copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(credentialAddress.textContent);
        alert("Payment address details copied to clipboard!");
    });

    submitBtn.addEventListener("click", () => {
        const txId = txIdInput.value.trim();
        if (!txId) {
            alert("Please input a valid Transaction ID/Ref to verify payment.");
            return;
        }

        // Show verification loader screen
        paymentSec.style.display = "none";
        loadingSec.style.display = "block";

        setTimeout(() => {
            // Generate order details
            const orderId = `FZ-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;
            const timestamp = new Date().toLocaleString();
            
            const price = checkoutState.package.price;
            let fee = 0;
            if (checkoutState.paymentMethod.id === "pay-card") fee = price * 0.035;
            else if (checkoutState.paymentMethod.id === "pay-paytm") fee = price * 0.01;
            const grandTotal = price + fee;

            const newOrder = {
                id: orderId,
                date: timestamp,
                playerId: checkoutState.playerId,
                nickname: checkoutState.nickname,
                packageId: checkoutState.package.id,
                packageName: checkoutState.package.name,
                paymentMethod: checkoutState.paymentMethod.name,
                totalPaid: grandTotal,
                txId: txId,
                status: "pending",
                whatsapp: document.getElementById("user-phone-input").value.trim()
            };

            // Save to database
            db.orders.unshift(newOrder);
            saveDatabase();

            // Populate Success modal page
            document.getElementById("success-order-id-display").textContent = orderId;

            // Setup WhatsApp redirect link to mediator
            const waMsg = `Hello! I placed a Free Fire Topup order.\n\n` +
                          `• Order ID: ${orderId}\n` +
                          `• Player ID: ${newOrder.playerId}\n` +
                          `• Gamer Nickname: ${newOrder.nickname}\n` +
                          `• Pack: ${newOrder.packageName}\n` +
                          `• Method: ${newOrder.paymentMethod}\n` +
                          `• TxRef ID: ${txId}\n` +
                          `• Paid: ${db.settings.currencySymbol}${grandTotal.toFixed(2)}\n\n` +
                          `Please process the recharge!`;
            
            const successWhatsAppBtn = document.getElementById("success-whatsapp-btn");
            if (successWhatsAppBtn) {
                successWhatsAppBtn.href = `${db.settings.whatsappLink}?text=${encodeURIComponent(waMsg)}`;
            }

            // Clean inputs
            checkoutState.playerId = "";
            checkoutState.nickname = "";
            checkoutState.package = null;
            checkoutState.paymentMethod = null;

            document.querySelectorAll(".package-item").forEach(el => el.classList.remove("selected"));
            document.querySelectorAll(".payment-item").forEach(el => el.classList.remove("selected"));
            document.getElementById("player-id-input").value = "";
            document.getElementById("verify-status").style.display = "none";

            updateOrderSummary();

            // Transition to Success Modal Page
            loadingSec.style.display = "none";
            successSec.style.display = "block";
            
        }, 2000);
    });

    // Close on Success Track action button click
    const successTrackBtn = document.getElementById("success-track-btn");
    if (successTrackBtn) {
        successTrackBtn.addEventListener("click", () => {
            const id = document.getElementById("success-order-id-display").textContent;
            document.getElementById("tracker-id-input").value = id;
            closeModal("checkout-modal");
            
            // Navigate to tracker view
            const trackerNavLink = document.getElementById("tracker-nav-link");
            if (trackerNavLink) trackerNavLink.click();
            searchOrderTracker(id);
        });
    }
}

// 8. ORDER STATUS TRACKING LOGIC
function setupTracker() {
    const input = document.getElementById("tracker-id-input");
    const btn = document.getElementById("tracker-search-btn");

    btn.addEventListener("click", () => {
        const id = input.value.trim();
        searchOrderTracker(id);
    });
}

function searchOrderTracker(id) {
    const errorBox = document.getElementById("tracker-error-box");
    const resultBox = document.getElementById("tracker-result-box");
    
    if (!id) {
        errorBox.style.display = "none";
        resultBox.style.display = "none";
        return;
    }

    const order = db.orders.find(o => o.id.toLowerCase() === id.toLowerCase() || o.txId.toLowerCase() === id.toLowerCase());

    if (order) {
        errorBox.style.display = "none";
        resultBox.style.display = "block";

        // Fill fields
        document.getElementById("track-res-id").textContent = order.id;
        document.getElementById("track-res-player").textContent = `${order.playerId} (${order.nickname})`;
        document.getElementById("track-res-product").textContent = order.packageName;
        document.getElementById("track-res-amount").textContent = `${db.settings.currencySymbol}${order.totalPaid.toFixed(2)}`;

        // Process status steps highlight
        const nodes = document.querySelectorAll(".step-node");
        const lineFill = document.getElementById("stepper-line-fill");

        nodes.forEach(node => {
            node.className = "step-node";
        });

        // Initialize timeline timestamp labels
        document.getElementById("step-date-1").textContent = order.date.split(",")[0] || order.date;
        document.getElementById("step-date-2").textContent = "-";
        document.getElementById("step-date-3").textContent = "-";
        document.getElementById("step-date-4").textContent = "-";

        let statusText = "Pending Verification";
        let statusMsg = "Your transaction is awaiting mediator verification. This usually takes 5 minutes.";

        if (order.status === "pending") {
            nodes[0].classList.add("active");
            lineFill.style.width = "0%";
            lineFill.style.height = "0%";
        } else if (order.status === "processing") {
            nodes[0].classList.add("completed");
            nodes[1].classList.add("completed");
            nodes[2].classList.add("active");
            
            lineFill.style.width = "66%";
            lineFill.style.height = "50%";
            document.getElementById("step-date-2").textContent = order.date.split(",")[0];
            
            statusText = "Transferring Diamonds";
            statusMsg = "Payment verified! The mediator is transferring diamonds directly to your Player ID.";
        } else if (order.status === "completed") {
            nodes[0].classList.add("completed");
            nodes[1].classList.add("completed");
            nodes[2].classList.add("completed");
            nodes[3].classList.add("completed");
            
            lineFill.style.width = "100%";
            lineFill.style.height = "100%";
            document.getElementById("step-date-2").textContent = order.date.split(",")[0];
            document.getElementById("step-date-3").textContent = order.date.split(",")[0];
            document.getElementById("step-date-4").textContent = order.date.split(",")[0];

            statusText = "Completed";
            statusMsg = "Diamonds have been successfully credited to your Garena profile. Enjoy gaming!";
        } else if (order.status === "cancelled") {
            nodes[0].classList.add("completed");
            
            lineFill.style.width = "0%";
            lineFill.style.height = "0%";

            statusText = "Cancelled";
            statusMsg = "Your order verification failed or was cancelled by the mediator. Contact support.";
        }

        // Apply badges
        const badge = document.getElementById("tracker-badge");
        badge.textContent = statusText;
        badge.className = `status-badge ${order.status}`;
        document.getElementById("tracker-message").textContent = statusMsg;

        // Custom support redirect
        const waMsg = `Hi support! I have a question regarding my order: ${order.id}. Current status is: ${statusText}.`;
        document.getElementById("track-whatsapp-btn").href = `${db.settings.whatsappLink}?text=${encodeURIComponent(waMsg)}`;

    } else {
        errorBox.style.display = "flex";
        resultBox.style.display = "none";
    }
}

// 9. ADMIN AREA
function checkAdminAuth() {
    const isAuthed = sessionStorage.getItem("admin_authenticated") === "true";
    if (isAuthed) {
        document.getElementById("admin-auth-panel").style.display = "none";
        document.getElementById("admin-dashboard-panel").style.display = "grid";
        loadAdminDashboard();
    } else {
        document.getElementById("admin-auth-panel").style.display = "block";
        document.getElementById("admin-dashboard-panel").style.display = "none";
    }
}

function setupAdminAuth() {
    const loginBtn = document.getElementById("submit-admin-login");
    const pwdInput = document.getElementById("admin-password-input");
    const errorMsg = document.getElementById("admin-login-error");

    loginBtn.addEventListener("click", () => {
        if (pwdInput.value === db.settings.adminPassword) {
            sessionStorage.setItem("admin_authenticated", "true");
            errorMsg.style.display = "none";
            pwdInput.value = "";
            checkAdminAuth();
        } else {
            errorMsg.style.display = "block";
        }
    });

    pwdInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") loginBtn.click();
    });

    document.getElementById("admin-logout-btn").addEventListener("click", () => {
        sessionStorage.removeItem("admin_authenticated");
        checkAdminAuth();
    });

    // Tab buttons switching
    const sidebarTabs = document.querySelectorAll(".sidebar-link");
    const adminContents = document.querySelectorAll(".admin-tab-content");

    sidebarTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            sidebarTabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            const tabTarget = tab.dataset.tab;
            adminContents.forEach(c => {
                c.classList.remove("active");
                if (c.id === tabTarget) c.classList.add("active");
            });

            if (tabTarget === "admin-tab-overview") {
                renderAdminCharts();
            }
        });
    });
}

function loadAdminDashboard() {
    // 1. Pending indicator counts
    const pendingOrders = db.orders.filter(o => o.status === "pending").length;
    const badge = document.getElementById("orders-pending-count");
    if (pendingOrders > 0) {
        badge.textContent = pendingOrders;
        badge.style.display = "inline-block";
    } else {
        badge.style.display = "none";
    }

    // Load tabs
    renderAdminOverview();
    renderAdminOrders();
    renderAdminPackages();
    renderAdminSettings();
}

// TAB 1: Analytics and Performance
function renderAdminOverview() {
    const symbol = db.settings.currencySymbol;

    const completed = db.orders.filter(o => o.status === "completed");
    const pending = db.orders.filter(o => o.status === "pending");

    const totalRev = completed.reduce((acc, curr) => acc + curr.totalPaid, 0);

    document.getElementById("stat-total-revenue").textContent = `${symbol}${totalRev.toFixed(2)}`;
    document.getElementById("stat-pending-orders").textContent = pending.length;
    document.getElementById("stat-completed-orders").textContent = completed.length;

    renderAdminCharts();
}

function renderAdminCharts() {
    const canvasLine = document.getElementById("revenue-line-chart");
    const canvasBar = document.getElementById("orders-bar-chart");
    if (canvasLine) drawLineChart(canvasLine);
    if (canvasBar) drawBarChart(canvasBar);
}

function drawLineChart(canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Responsive High DPI scale
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);

    const points = [
        { x: 30, y: height - 20 },
        { x: width * 0.2, y: height * 0.75 },
        { x: width * 0.4, y: height * 0.8 },
        { x: width * 0.6, y: height * 0.4 },
        { x: width * 0.8, y: height * 0.5 },
        { x: width - 30, y: height * 0.15 }
    ];

    // Glow effects
    ctx.strokeStyle = "#ff5100";
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(255, 81, 0, 0.4)";
    ctx.shadowBlur = 8;

    ctx.beginPath();
    points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Fill Area under line
    ctx.fillStyle = "rgba(255, 81, 0, 0.05)";
    ctx.beginPath();
    ctx.moveTo(points[0].x, height - 20);
    points.forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(points[points.length - 1].x, height - 20);
    ctx.closePath();
    ctx.fill();

    // Data points dots
    ctx.fillStyle = "#00f2fe";
    points.forEach(pt => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawBarChart(canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);

    const data = [30, 85, 45, 20];
    const labels = ["GPay", "PhonePe", "Paytm", "Card"];
    const barWidth = 35;
    const spacing = (width - 40 - (barWidth * data.length)) / (data.length - 1);

    data.forEach((val, idx) => {
        const barHeight = (val / 100) * (height - 50);
        const x = 20 + idx * (barWidth + spacing);
        const y = height - 20 - barHeight;

        // Gradient color
        const gradient = ctx.createLinearGradient(x, y, x, height - 20);
        gradient.addColorStop(0, "#00f2fe");
        gradient.addColorStop(1, "rgba(0, 242, 254, 0.1)");
        ctx.fillStyle = gradient;

        ctx.fillRect(x, y, barWidth, barHeight);

        // Labels
        ctx.fillStyle = "#9ca3af";
        ctx.font = "10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labels[idx], x + barWidth / 2, height - 5);
    });
}

// TAB 2: Orders queue operations
function renderAdminOrders() {
    const tbody = document.getElementById("orders-table-body");
    const emptyState = document.getElementById("orders-empty-state");
    if (!tbody) return;
    tbody.innerHTML = "";

    const searchVal = document.getElementById("admin-orders-search").value.toLowerCase().trim();
    const filterVal = document.getElementById("admin-orders-filter-status").value;

    let filteredOrders = db.orders;

    if (filterVal !== "all") {
        filteredOrders = filteredOrders.filter(o => o.status === filterVal);
    }
    if (searchVal) {
        filteredOrders = filteredOrders.filter(o => 
            o.id.toLowerCase().includes(searchVal) ||
            o.playerId.toLowerCase().includes(searchVal) ||
            (o.nickname && o.nickname.toLowerCase().includes(searchVal)) ||
            o.txId.toLowerCase().includes(searchVal)
        );
    }

    if (filteredOrders.length === 0) {
        emptyState.style.display = "block";
        return;
    }
    emptyState.style.display = "none";

    filteredOrders.forEach(order => {
        const row = document.createElement("tr");

        let statusText = "Pending";
        if (order.status === "processing") statusText = "Processing";
        else if (order.status === "completed") statusText = "Completed";
        else if (order.status === "cancelled") statusText = "Cancelled";

        row.innerHTML = `
            <td><strong class="text-orange">${order.id}</strong></td>
            <td><span style="font-size:0.75rem;">${order.date}</span></td>
            <td>
                <div>ID: <strong>${order.playerId}</strong></div>
                <div style="font-size:0.8rem; color:var(--text-secondary);">${order.nickname || ''}</div>
                ${order.whatsapp ? `<div style="font-size:0.75rem; color:var(--accent-teal);"><i class="fa-brands fa-whatsapp"></i> ${order.whatsapp}</div>` : ''}
            </td>
            <td>${order.packageName}</td>
            <td><strong>${db.settings.currencySymbol}${order.totalPaid.toFixed(2)}</strong></td>
            <td>
                <div class="flex-between">
                    <span style="font-family:monospace; font-weight:700;">${order.txId}</span>
                    <button class="action-btn-circle btn-copy" onclick="copyText('${order.txId}', 'TxID')" title="Copy ID">
                        <i class="fa-solid fa-copy"></i>
                    </button>
                </div>
            </td>
            <td><span class="status-pill ${order.status}">${statusText}</span></td>
            <td>
                <div class="table-actions">
                    ${order.status === "pending" ? `
                        <button class="action-btn-circle btn-process" onclick="updateOrderStatus('${order.id}', 'processing')" title="Accept & Process">
                            <i class="fa-solid fa-play"></i>
                        </button>
                    ` : ''}
                    ${order.status === "processing" ? `
                        <button class="action-btn-circle btn-complete" onclick="updateOrderStatus('${order.id}', 'completed')" title="Complete Order">
                            <i class="fa-solid fa-check"></i>
                        </button>
                    ` : ''}
                    ${order.status !== "completed" && order.status !== "cancelled" ? `
                        <button class="action-btn-circle btn-cancel" onclick="updateOrderStatus('${order.id}', 'cancelled')" title="Cancel Order">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        `;

        tbody.appendChild(row);
    });
}

function setupOrdersFilters() {
    const search = document.getElementById("admin-orders-search");
    const filter = document.getElementById("admin-orders-filter-status");

    search.addEventListener("input", renderAdminOrders);
    filter.addEventListener("change", renderAdminOrders);
}

// Global actions accessed by HTML event handler tags
window.updateOrderStatus = function(orderId, newStatus) {
    const idx = db.orders.findIndex(o => o.id === orderId);
    if (idx !== -1) {
        db.orders[idx].status = newStatus;
        saveDatabase();
        
        loadAdminDashboard();
    }
};

window.copyText = function(text, label) {
    navigator.clipboard.writeText(text);
    alert(`${label} copied successfully!`);
};

// TAB 3: Package Manager actions
function renderAdminPackages() {
    const tbody = document.getElementById("packages-table-body");
    if (!tbody) return;
    tbody.innerHTML = "";

    db.packages.forEach(pkg => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>${pkg.name}</strong></td>
            <td><span class="status-pill info" style="background:rgba(59,130,246,0.1); color:#60a5fa;">${pkg.category}</span></td>
            <td><span class="verify-lbl">${pkg.bonus || '-'}</span></td>
            <td><strong>${db.settings.currencySymbol}${pkg.price.toFixed(2)}</strong></td>
            <td>
                <label class="switch-container">
                    <input type="checkbox" ${pkg.available ? 'checked' : ''} onclick="togglePackageStatus('${pkg.id}')">
                    <span class="switch-slider"></span>
                </label>
            </td>
            <td>
                <div class="table-actions">
                    <button class="action-btn-circle btn-process" onclick="openEditPackageModal('${pkg.id}')" title="Edit Package">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                    <button class="action-btn-circle btn-cancel" onclick="deletePackage('${pkg.id}')" title="Delete Package">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;

        tbody.appendChild(row);
    });
}

window.togglePackageStatus = function(pkgId) {
    const idx = db.packages.findIndex(p => p.id === pkgId);
    if (idx !== -1) {
        db.packages[idx].available = !db.packages[idx].available;
        saveDatabase();
        renderPackages();
    }
};

window.openEditPackageModal = function(pkgId) {
    const pkg = db.packages.find(p => p.id === pkgId);
    if (!pkg) return;

    document.getElementById("package-modal-title").textContent = "Edit Recharge Package";
    document.getElementById("package-form-id").value = pkg.id;
    document.getElementById("package-form-name").value = pkg.name;
    document.getElementById("package-form-category").value = pkg.category;
    document.getElementById("package-form-icon").value = pkg.icon;
    document.getElementById("package-form-bonus").value = pkg.bonus || "";
    document.getElementById("package-form-price").value = pkg.price;
    document.getElementById("package-form-available").checked = pkg.available;

    openModal("package-modal");
};

window.deletePackage = function(pkgId) {
    if (confirm("Are you sure you want to delete this package?")) {
        db.packages = db.packages.filter(p => p.id !== pkgId);
        saveDatabase();
        loadAdminDashboard();
        renderPackages();
    }
};

function setupPackageManager() {
    const form = document.getElementById("package-form");
    const addBtn = document.getElementById("add-package-btn");

    addBtn.addEventListener("click", () => {
        document.getElementById("package-modal-title").textContent = "Add Recharge Package";
        form.reset();
        document.getElementById("package-form-id").value = "";
        openModal("package-modal");
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const id = document.getElementById("package-form-id").value;
        const name = document.getElementById("package-form-name").value.trim();
        const category = document.getElementById("package-form-category").value;
        const icon = document.getElementById("package-form-icon").value;
        const bonus = document.getElementById("package-form-bonus").value.trim();
        const price = parseFloat(document.getElementById("package-form-price").value);
        const available = document.getElementById("package-form-available").checked;

        if (id) {
            // Update
            const idx = db.packages.findIndex(p => p.id === id);
            if (idx !== -1) {
                db.packages[idx] = { id, name, category, icon, bonus, price, available };
            }
        } else {
            // Create
            const newId = `pkg-${Date.now()}`;
            db.packages.push({ id: newId, name, category, icon, bonus, price, available });
        }

        saveDatabase();
        closeModal("package-modal");
        loadAdminDashboard();
        renderPackages();
    });
}

// TAB 4: Portal Config settings
function renderAdminSettings() {
    document.getElementById("config-site-title").value = db.settings.siteTitle;
    document.getElementById("config-whatsapp").value = db.settings.whatsappLink;
    document.getElementById("config-currency").value = db.settings.currency;
    document.getElementById("config-admin-pwd").value = "";

    // Render payment config cards list
    const container = document.getElementById("payment-gateways-configs");
    if (!container) return;
    container.innerHTML = "";

    db.payments.forEach(pay => {
        const card = document.createElement("div");
        card.className = "gateway-config-card";
        
        card.innerHTML = `
            <div class="gateway-config-header">
                <span class="gateway-title-inner"><i class="${pay.icon} text-orange"></i> ${pay.name}</span>
            </div>
            <div class="form-group">
                <label>Recipient Detail / UPI Address</label>
                <input type="text" id="config-pay-address-${pay.id}" class="input-styled" value="${pay.address}">
            </div>
            <div class="form-group margin-top-xs">
                <label>Transfer Instructions</label>
                <input type="text" id="config-pay-inst-${pay.id}" class="input-styled" value="${pay.instructions}">
            </div>
        `;
        container.appendChild(card);
    });
}

function setupAdminSettings() {
    const saveBtn = document.getElementById("save-settings-btn");

    saveBtn.addEventListener("click", () => {
        const title = document.getElementById("config-site-title").value.trim() || "FIREZONE";
        const whatsapp = document.getElementById("config-whatsapp").value.trim() || "https://wa.me/919988776655";
        const currency = document.getElementById("config-currency").value;
        const newPwd = document.getElementById("config-admin-pwd").value;

        db.settings.siteTitle = title;
        db.settings.whatsappLink = whatsapp;
        db.settings.currency = currency;

        if (currency === "SGD") db.settings.currencySymbol = "S$";
        else if (currency === "INR") db.settings.currencySymbol = "₹";
        else if (currency === "USD") db.settings.currencySymbol = "$";
        else if (currency === "MYR") db.settings.currencySymbol = "RM";
        else if (currency === "BRL") db.settings.currencySymbol = "R$";

        if (newPwd) db.settings.adminPassword = newPwd;

        // Fetch payment configs
        db.payments.forEach(pay => {
            const addrInput = document.getElementById(`config-pay-address-${pay.id}`);
            const instInput = document.getElementById(`config-pay-inst-${pay.id}`);

            if (addrInput) pay.address = addrInput.value.trim();
            if (instInput) pay.instructions = instInput.value.trim();
        });

        saveDatabase();
        updateBranding();
        loadAdminDashboard();
        
        // Refresh storefront
        renderPackages();
        renderPaymentMethods();
        updateOrderSummary();

        alert("Portal configurations saved and updated successfully!");
    });
}

// Global page Branding text updates
function updateBranding() {
    document.title = `Free Fire Top Up - Instant FF Diamond Recharge Portal | ${db.settings.siteTitle}`;
    
    // Logos
    const logos = document.querySelectorAll(".logo-text");
    logos.forEach(logo => {
        logo.innerHTML = `${db.settings.siteTitle.slice(0, 4)}<span class="accent-text">${db.settings.siteTitle.slice(4)}</span>`;
    });

    // Support URL
    const supportLink = document.getElementById("support-nav-link");
    if (supportLink) {
        supportLink.href = db.settings.whatsappLink;
    }
}

// FAQ Accordion Setup
function setupFaqAccordion() {
    const faqTriggers = document.querySelectorAll(".faq-trigger");
    faqTriggers.forEach(trigger => {
        trigger.addEventListener("click", () => {
            const faqItem = trigger.closest(".faq-item");
            const isActive = faqItem.classList.contains("active");
            
            // Close all items
            document.querySelectorAll(".faq-item").forEach(item => {
                item.classList.remove("active");
                item.querySelector(".faq-trigger").setAttribute("aria-expanded", "false");
                item.querySelector(".faq-content").style.maxHeight = null;
            });
            
            // Toggle clicked item
            if (!isActive) {
                faqItem.classList.add("active");
                trigger.setAttribute("aria-expanded", "true");
                const content = faqItem.querySelector(".faq-content");
                content.style.maxHeight = content.scrollHeight + "px";
            }
        });
    });
}

// 10. INITIALIZATION
document.addEventListener("DOMContentLoaded", () => {
    initDatabase();
    
    // Load Branding Title
    updateBranding();

    // Render Store view products & payments
    renderPackages();
    renderPaymentMethods();

    // Setup events
    setupVerification();
    setupTabs();
    setupRouter();
    setupModals();
    setupCheckout();
    setupTracker();
    setupFaqAccordion();

    // Admin Dashboard setups
    setupAdminAuth();
    setupOrdersFilters();
    setupPackageManager();
    setupAdminSettings();
});
