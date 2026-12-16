const API_URL = "http://127.0.0.1:8000";

function escapeHTML(text) {
    const box = document.createElement("div");
    box.textContent = text;
    return box.innerHTML;
}

function titleCase(text) {
    return text.trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

async function fetchPrediction(crop, season, price, quantity) {
    const query = new URLSearchParams({ crop, season, price, quantity });
    let response;

    try {
        response = await fetch(`${API_URL}/predict?${query}`);
    } catch (error) {
        throw new Error("Could not connect to the AI server. Make sure FastAPI is running on port 8000.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(typeof data.detail === "string" ? data.detail : "Prediction request failed.");
    }

    return data;
}

// One source for the demand numbers on the top card, dashboard, chart and voice assistant
const marketDemand = {};

async function loadMarketDemand() {
    const month = new Date().getMonth() + 1;
    const season = month >= 3 && month <= 5 ? "Summer"
        : month >= 6 && month <= 9 ? "Monsoon" : "Winter";

    for (const [crop, price] of [["Tomato", 23], ["Onion", 29], ["Potato", 25]]) {
        try {
            const data = await fetchPrediction(crop, season, price, 500);
            const demand = Number(data.predicted_demand);

            marketDemand[crop.toLowerCase()] = demand;
            document.getElementById(crop.toLowerCase() + "Demand").textContent =
                demand.toFixed(1) + "%";
            updateDemandChart(crop, demand);

            if (crop === "Tomato") {
                document.getElementById("heroDemand").textContent = demand.toFixed(1) + "%";
                document.getElementById("heroLevel").textContent =
                    demand >= 70 ? "High demand predicted"
                    : demand >= 50 ? "Moderate demand predicted" : "Low demand predicted";
                document.getElementById("heroPrice").textContent =
                    "\u20B9" + Number(data.suggested_price).toFixed(0) + " / kg";
            }
        } catch (error) {
            console.error(error);
        }
    }
}

async function generatePrediction() {

    const crop = titleCase(document.getElementById("cropInput").value);
    const season = document.getElementById("seasonInput").value;
    const price = Number(document.getElementById("priceInput").value);
    const quantity = Number(document.getElementById("quantityInput").value);

    if (!crop || !season || !price || !quantity) {
        alert("Please enter crop, season, price and quantity.");
        return;
    }

    try {

        const data = await fetchPrediction(crop, season, price, quantity);

        const demand = Number(data.predicted_demand);
        const suggestedPrice = Number(data.suggested_price);

        // The "Your prediction" box shows this result; market cards stay the same

        let level;
        let recommendation;
        let levelClass;

        if (demand >= 70) {

            level = "High demand";
            levelClass = "high";

            recommendation =
                "Good time to sell. Prioritize direct buyers and bulk orders.";

        } else if (demand >= 50) {

            level = "Moderate demand";
            levelClass = "medium";

            recommendation =
                "Sell gradually and continue monitoring market demand.";

        } else {

            level = "Low demand";
            levelClass = "low";

            recommendation =
                "Consider finding more buyers or waiting for better demand.";
        }

        document.getElementById("predictionResult").innerHTML = `

            <div class="result-header">

                <h3>🌾 ${escapeHTML(crop)}</h3>

                <span class="result-badge ${levelClass}">
                    ${level}
                </span>

            </div>

            <p class="result-label">
                Predicted demand
            </p>

            <h1>
                ${demand.toFixed(1)}%
            </h1>

            <div class="result-row">

                <span>Suggested price</span>

                <strong>
                    ₹${suggestedPrice.toFixed(0)} / kg
                </strong>

            </div>

            <div class="result-row">

                <span>Available quantity</span>

                <strong>
                    ${quantity} kg
                </strong>

            </div>

            <div class="recommendation">

                <p>
                    Recommendation
                </p>

                <strong>
                    ${recommendation}
                </strong>

            </div>

        `;

    } catch (error) {

        console.error(error);

        alert(error.message);
    }
}


// =============================
// CONSUMER ORDER SYSTEM
// =============================

function startOrder(button) {

    const product = button.dataset.product;
    const price = Number(button.dataset.price);

    const quantity = prompt(
        `Enter quantity for ${product} (in kg):`
    );

    if (quantity === null) {
        return;
    }

    const qty = Number(quantity);

    if (!qty || qty <= 0) {
        alert("Please enter a valid quantity.");
        return;
    }

    const total = price * qty;

    const orderId =
        "AGRI" + Math.floor(100000 + Math.random() * 900000);

    const confirmOrder = confirm(
        `Product: ${product}\n` +
        `Price: ₹${price} / kg\n` +
        `Quantity: ${qty} kg\n` +
        `Total: ₹${total}\n\n` +
        `Place this order?`
    );

    if (!confirmOrder) {
        return;
    }
     localStorage.setItem("farmerOrderStatus", "0");
    const order = {
        orderId: orderId,
        product: product,
        price: price,
        quantity: qty,
        total: total,
        status: "Order Confirmed"
    };

    localStorage.setItem(
        "agriDirectOrder",
        JSON.stringify(order)
    );

    displayOrder(order);

    alert(
        `Order Confirmed!\n\n` +
        `Order ID: ${orderId}\n\n` +
        `Your order has been placed successfully.`
    );
}


// =============================
// DISPLAY ORDER
// =============================

let trackingTimer = null;
let trackingMapView = null;

function stopTracking() {
    clearInterval(trackingTimer);
    trackingTimer = null;

    if (trackingMapView) {
        trackingMapView.remove();
        trackingMapView = null;
    }
}

function displayOrder(order) {

    stopTracking();

    const container =
        document.getElementById("orderContainer");

    if (!container) {
        return;
    }

    container.innerHTML = `

        <div class="order-card">

            <div class="order-header">

                <div>
                    <p class="order-label">
                        ORDER ID
                    </p>

                    <h3>
                        ${order.orderId}
                    </h3>
                </div>

                <span class="order-status">
                    ${order.status}
                </span>

            </div>

            <hr>

            <div class="order-details">

                <div>
                    <span>Product</span>
                    <strong>${order.product}</strong>
                </div>

                <div>
                    <span>Price</span>
                    <strong>₹${order.price} / kg</strong>
                </div>

                <div>
                    <span>Quantity</span>
                    <strong>${order.quantity} kg</strong>
                </div>

                <div>
                    <span>Total</span>
                    <strong>₹${order.total}</strong>
                </div>

            </div>

            <button
                class="track-order-btn"
                onclick="trackOrder()"
            >
                Track Order
            </button>

        </div>

    `;
}


// =============================
// LOAD SAVED ORDER
// =============================

function loadOrder() {

    const savedOrder =
        localStorage.getItem("agriDirectOrder");

    if (savedOrder) {

        const order = JSON.parse(savedOrder);

        displayOrder(order);
    }
}


function trackOrder() {

    const order = JSON.parse(
        localStorage.getItem("agriDirectOrder")
    );

    if (!order) {
        alert("No order found.");
        return;
    }

    stopTracking();

    const container =
        document.getElementById("orderContainer");

    const stages = [
        {
            name: "Order Confirmed",
            description: "Your order has been confirmed."
        },
        {
            name: "Farmer Processing",
            description: "Farmer is preparing your produce."
        },
        {
            name: "Picked Up",
            description: "Your order has been collected."
        },
        {
            name: "In Transit",
            description: "Your order is on the way."
        },
        {
            name: "Near You",
            description: "Delivery partner is approaching."
        },
        {
            name: "Delivered",
            description: "Your order has been delivered."
        }
    ];

    const route = [
        [12.8566, 77.7868],
        [12.8700, 77.7700],
        [12.8850, 77.7500],
        [12.9000, 77.7300],
        [12.9150, 77.7100],
        [12.9300, 77.6900]
    ];

    const farmerStatus =
    Number(
        localStorage.getItem("farmerOrderStatus") || 0
    );

const farmerToConsumerStage = [
    0, // Confirmed
    1, // Preparing → Farmer Processing
    2, // Ready for Pickup → Picked Up
    3, // Picked Up → In Transit
    5  // Delivered
];

let currentStage =
    farmerToConsumerStage[farmerStatus] ?? 0;

    // =============================
    // CREATE TRACKING PAGE ONCE
    // =============================

    let timelineHTML = "";

    stages.forEach((stage, index) => {

        timelineHTML += `

            <div class="tracking-step ${
                index === 0 ? "active" : ""
            }" data-stage="${index}">

                <div class="tracking-dot">
                    ${index === 0 ? "●" : "○"}
                </div>

                <div>
                    <strong>
                        ${stage.name}
                    </strong>

                    <p>
                        ${stage.description}
                    </p>
                </div>

            </div>

        `;
    });

    container.innerHTML = `

        <div class="order-card tracking-card">

            <div class="order-header">

                <div>

                    <p class="order-label">
                        ORDER ID
                    </p>

                    <h3>
                        ${order.orderId}
                    </h3>

                </div>

                <span
                    class="order-status"
                    id="trackingStatus"
                >
                    Order Confirmed
                </span>

            </div>

            <hr>

            <h3 class="tracking-title">
                Live Order Tracking
            </h3>

            <div class="tracking-timeline">

                ${timelineHTML}

            </div>

            <div class="delivery-map">

                <h3>
                    Delivery Route
                </h3>

                <div id="trackingMap"></div>

                <p class="map-note">
                    Prototype simulated location — not real-time GPS.
                </p>

            </div>

            <button
                class="track-order-btn"
                onclick="loadOrder()"
            >
                Back to Order
            </button>

        </div>

    `;


    // =============================
    // CREATE MAP
    // =============================

    if (typeof L === "undefined") {

        alert(
            "Map library could not be loaded. " +
            "Please check your internet connection."
        );

        return;
    }

    const map = trackingMapView = L.map("trackingMap").setView(
        route[0],
        12
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution:
                "&copy; OpenStreetMap contributors"
        }
    ).addTo(map);


    // Delivery route

    const deliveryRoute =
        L.polyline(
            route,
            {
                weight: 5
            }
        ).addTo(map);


    // Farmer marker

    L.marker(route[0])
        .addTo(map)
        .bindPopup(
            "Farmer / Collection Point"
        );


    // Consumer marker

    L.marker(route[route.length - 1])
        .addTo(map)
        .bindPopup(
            "Consumer / Buyer"
        );


    // Moving delivery marker

    const deliveryMarker =
        L.marker(route[0])
            .addTo(map)
            .bindPopup(
                "Delivery Partner"
            );


    map.fitBounds(
        deliveryRoute.getBounds()
    );


    // =============================
    // AUTOMATIC STAGE CHANGE
    // =============================

   trackingTimer = setInterval(() => {

    const farmerStatus =
        Number(
            localStorage.getItem("farmerOrderStatus") || 0
        );

    currentStage =
        farmerToConsumerStage[farmerStatus] ?? 0;


    // Update status text

    document.getElementById(
        "trackingStatus"
    ).textContent =
        stages[currentStage].name;


    // Update timeline colors

    const steps =
        document.querySelectorAll(
            ".tracking-step"
        );

    steps.forEach((step, index) => {

        step.classList.remove(
            "completed",
            "active"
        );

        const dot =
            step.querySelector(
                ".tracking-dot"
            );

        if (index < currentStage) {

            step.classList.add(
                "completed"
            );

            dot.textContent = "✓";

        } else if (index === currentStage) {

            step.classList.add(
                "active"
            );

            dot.textContent = "●";

        } else {

            dot.textContent = "○";
        }

    });


    // Move delivery marker

    deliveryMarker.setLatLng(
        route[currentStage]
    );

    deliveryMarker.bindPopup(
        "Delivery Partner<br>" +
        "Stage: " +
        stages[currentStage].name
    );


}, 1000);
}

loadOrder();
function optimizeRoute() {

    const result =
        document.getElementById("routeResult");

    if (!result) {
        return;
    }

    result.innerHTML = `
        <span>Finding the most efficient route...</span>
    `;

    setTimeout(() => {

        result.innerHTML = `
            <strong>✓ Optimized Route Found</strong><br><br>

            <span>
                Ravi FPO
                → Collection Point
                → Bengaluru Buyer
            </span>

            <br><br>

            <span>
                Distance: <strong>18.5 km</strong>
            </span>

            <br>

            <span>
                Estimated delivery time: <strong>42 minutes</strong>
            </span>

            <br>

            <span>
                Route optimized for faster delivery
            </span>
        `;

    }, 1500);
}

// AI INSIGHTS DEMAND CHART

const chartCanvas = document.getElementById("demandChart");

let demandChart;

if (chartCanvas && typeof Chart !== "undefined") {

    demandChart = new Chart(chartCanvas, {

        type: "bar",

        data: {
            labels: [
                "Tomato",
                "Onion",
                "Potato"
            ],

            datasets: [
                {
                    label: "Predicted Demand",
                    data: [58, 51.8, 47.4],
                    borderWidth: 1,
                    borderRadius: 8
                }
            ]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {

                y: {
                    beginAtZero: true,
                    max: 100,

                    title: {
                        display: true,
                        text: "Demand (%)"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Crop"
                    }
                }

            }

        }

    });

}
function updateDemandChart(crop, demand) {

    if (!demandChart) {
        return;
    }

    const cropIndex = demandChart.data.labels.indexOf(crop);

    if (cropIndex !== -1) {
        demandChart.data.datasets[0].data[cropIndex] = demand;
        demandChart.update();
    }
}
// =============================
// VOICE ASSISTANT
// =============================

function startVoiceAssistant() {

    const status = document.getElementById("voiceStatus");
    const responseBox = document.getElementById("voiceResponse");

    if (!("webkitSpeechRecognition" in window)) {

        status.textContent =
            "Voice recognition is not supported in this browser.";

        return;
    }

    const recognition = new webkitSpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    status.textContent =
        "Listening... Please speak now.";

    recognition.start();

    recognition.onresult = function(event) {

        const spokenText =
            event.results[0][0].transcript.toLowerCase();

        responseBox.innerHTML =
            `<strong>You said:</strong> ${escapeHTML(spokenText)}`;

        let answer = "";

        const askedCrop = ["tomato", "onion", "potato"]
            .find(name => spokenText.includes(name));

        if (askedCrop && spokenText.includes("demand")) {

            answer = askedCrop in marketDemand
                ? `The current prototype predicts ${askedCrop} demand at about ${marketDemand[askedCrop].toFixed(0)} percent.`
                : "I cannot reach the AI server right now.";

        } else if (
            spokenText.includes("price")
        ) {

            answer =
                "AgriDirect AI provides a suggested selling price based on predicted demand.";

        } else if (
            spokenText.includes("marketplace")
        ) {

            answer =
                "The marketplace allows consumers and bulk buyers to purchase produce directly from farmers.";

        } else {

            answer =
                "I can help with crop demand, prices and the AgriDirect marketplace.";

        }

        responseBox.innerHTML +=
            `<br><br><strong>AgriDirect AI:</strong> ${answer}`;

        speakAnswer(answer);

        status.textContent =
            "Voice assistant is ready.";

    };

    recognition.onerror = function() {

        status.textContent =
            "Could not hear you. Please try again.";

    };

    recognition.onend = function() {

        if (status.textContent === "Listening... Please speak now.") {

            status.textContent =
                "Voice assistant is ready.";

        }

    };
}


// =============================
// VOICE RESPONSE
// =============================

function speakAnswer(text) {

    if ("speechSynthesis" in window) {

        const speech =
            new SpeechSynthesisUtterance(text);

        speech.lang = "en-IN";
        speech.rate = 0.95;
        speech.pitch = 1;

        window.speechSynthesis.speak(speech);
    }
}
function openFarmerDashboard() {

    const dashboard = document.createElement("div");

    dashboard.id = "farmerDashboard";

    dashboard.innerHTML = `
        <div class="farmer-dashboard-overlay">

            <div class="farmer-dashboard">

                <div class="farmer-dashboard-header">

                    <div>
                        <p class="dashboard-tag">
                            FARMER PORTAL
                        </p>

                        <h2>Farmer Dashboard</h2>

                        <p>
                            Manage your crops, orders and market insights.
                        </p>
                    </div>

                    <button
                        type="button"
                        class="dashboard-close"
                        onclick="closeFarmerDashboard()"
                    >
                        ×
                    </button>

                </div>

                <div class="farmer-dashboard-grid">

                    <div class="farmer-dashboard-card crop-dashboard-card">

                        <span>My Crops</span>

                        <strong id="myCropCount">0</strong>

                        <div id="myCropDetails">
                            <p>No crops added yet.</p>
                        </div>

                    </div>

                    <div class="farmer-dashboard-card">
                        <span>Orders</span>
                        <strong id="farmerOrderCount">0</strong>
                        <p>Orders placed (latest)</p>
                    </div>

                    <div class="farmer-dashboard-card">
                        <span>Expected Demand</span>
                        <strong id="farmerDemand">--</strong>
                        <p>For your crop</p>
                    </div>

                    <div class="farmer-dashboard-card">
                        <span>Order Value</span>
                        <strong id="farmerRevenue">₹0</strong>
                        <p>Latest order</p>
                    </div>

                </div>

                <div class="farmer-dashboard-actions">

                    <button
                        type="button"
                        onclick="openAddCropForm()"
                    >
                        Add Crop
                    </button>

                   <button
    type="button"
    onclick="openFarmerOrdersPanel()"
>
    View Orders
</button>
                    <button
                        type="button"
                        onclick="openFarmerInsights()"
                    >
                        AI Market Insights
                    </button>

                </div>

                <div id="farmerInsightsResult"></div>

            </div>

        </div>
    `;

    document.body.appendChild(dashboard);

    const lastOrder = JSON.parse(localStorage.getItem("agriDirectOrder"));

    if (lastOrder) {
        document.getElementById("farmerOrderCount").textContent = "1";
        document.getElementById("farmerRevenue").textContent = "₹" + lastOrder.total;
    }

    showFarmerDemand();


    // Load saved crop
    const savedCrop =
        localStorage.getItem("farmerCrop");

    if (savedCrop) {

        const crop =
            JSON.parse(savedCrop);

        document.getElementById(
            "myCropCount"
        ).textContent = "1";

        document.getElementById(
            "myCropDetails"
        ).innerHTML = `
            <div class="saved-crop-details">

                <p>
                    <strong>Crop:</strong>
                    ${escapeHTML(crop.name)}
                </p>

                <p>
                    <strong>Season:</strong>
                    ${crop.season}
                </p>

                <p>
                    <strong>Quantity:</strong>
                    ${crop.quantity} kg
                </p>

                <p>
                    <strong>Price:</strong>
                    ₹${crop.price} / kg
                </p>

            </div>
        `;
    }
}


async function showFarmerDemand() {
    const crop = JSON.parse(localStorage.getItem("farmerCrop"));
    const box = document.getElementById("farmerDemand");

    if (!crop || !box) {
        return;
    }

    try {
        const data = await fetchPrediction(crop.name, crop.season, crop.price, crop.quantity);
        box.textContent = Number(data.predicted_demand).toFixed(1) + "%";
    } catch (error) {
        box.textContent = "--";
    }
}

function closeFarmerDashboard() {

    const dashboard =
        document.getElementById("farmerDashboard");

    if (dashboard) {
        dashboard.remove();
    }

}
function openAddCropForm() {

    const form = document.createElement("div");

    form.id = "addCropForm";

    form.innerHTML = `
        <div class="add-crop-overlay">

            <div class="add-crop-card">

                <div class="add-crop-header">
                    <div>
                        <p class="dashboard-tag">
                            FARMER PORTAL
                        </p>

                        <h2>Add Crop</h2>

                        <p>
                            Add your crop details to the marketplace.
                        </p>
                    </div>

                    <button
                        type="button"
                        class="dashboard-close"
                        onclick="closeAddCropForm()"
                    >
                        ×
                    </button>
                </div>

                <div class="crop-form">

                    <label>
                        Crop Name
                        <input
                            type="text"
                            id="cropNameInput"
                            placeholder="Example: Tomato"
                        >
                    </label>

                    <label>
                        Season
                        <select id="cropSeasonInput">
                            <option value="">Select Season</option>
                            <option value="Summer">Summer</option>
                            <option value="Monsoon">Monsoon</option>
                            <option value="Winter">Winter</option>
                        </select>
                    </label>

                    <label>
                        Quantity (kg)
                        <input
                            type="number"
                            id="cropQuantityInput"
                            placeholder="Example: 500"
                            min="1"
                        >
                    </label>

                    <label>
                        Expected Price (₹/kg)
                        <input
                            type="number"
                            id="cropPriceInput"
                            placeholder="Example: 25"
                            min="1"
                        >
                    </label>

                    <button
                        type="button"
                        class="add-crop-submit"
                        onclick="addCrop()"
                    >
                        Add Crop
                    </button>

                    <p id="cropFormResult"></p>

                </div>

            </div>

        </div>
    `;

    document.body.appendChild(form);
    const savedCrop = localStorage.getItem("farmerCrop");

if (savedCrop) {

    const crop = JSON.parse(savedCrop);

    document.getElementById("cropNameInput").value =
        crop.name;

    document.getElementById("cropSeasonInput").value =
        crop.season;

    document.getElementById("cropQuantityInput").value =
        crop.quantity;

    document.getElementById("cropPriceInput").value =
        crop.price;
}
}


function closeAddCropForm() {

    const form =
        document.getElementById("addCropForm");

    if (form) {
        form.remove();
    }

}
function addCrop() {

    const cropName =
        titleCase(document.getElementById("cropNameInput").value);

    const season =
        document.getElementById("cropSeasonInput").value;

    const quantity =
        document.getElementById("cropQuantityInput").value;

    const price =
        document.getElementById("cropPriceInput").value;

    const result =
        document.getElementById("cropFormResult");

    if (!cropName || !season || !quantity || !price) {

        result.textContent =
            "Please fill in all crop details.";

        result.style.color = "#c0392b";

        return;
    }

    const crop = {
        name: cropName,
        season: season,
        quantity: Number(quantity),
        price: Number(price)
    };

    localStorage.setItem(
        "farmerCrop",
        JSON.stringify(crop)
    );

    result.textContent =
        "✓ Crop added successfully!";

    result.style.color = "#2f8f46";
    showFarmerDemand();
    const cropCount =
    document.getElementById("myCropCount");

const cropDetails =
    document.getElementById("myCropDetails");

if (cropCount) {
    cropCount.textContent = "1";
}

if (cropDetails) {
    cropDetails.innerHTML = `
        <div class="saved-crop-details">
            <p><strong>Crop:</strong> ${escapeHTML(crop.name)}</p>
            <p><strong>Season:</strong> ${crop.season}</p>
            <p><strong>Quantity:</strong> ${crop.quantity} kg</p>
            <p><strong>Price:</strong> ₹${crop.price} / kg</p>
        </div>
    `;
}
}
function openFarmerInsights() {

    const result =
        document.getElementById("farmerInsightsResult");

    if (!result) {
        return;
    }

    const savedCrop =
        localStorage.getItem("farmerCrop");

    if (!savedCrop) {
        result.innerHTML = `
            <div class="farmer-insights-card">
                <h3>AI Market Insights</h3>
                <p>Please add a crop first.</p>
            </div>
        `;
        return;
    }

    const crop = JSON.parse(savedCrop);

    result.innerHTML = `
        <div class="farmer-insights-card">
            <h3>AI Market Insights</h3>

            <div class="insights-loading">
                Analyzing your crop...
            </div>
        </div>
    `;

    fetchPrediction(crop.name, crop.season, crop.price, crop.quantity)
    .then(data => {

        result.innerHTML = `
            <div class="farmer-insights-card">

                <div class="insights-header">
                    <div>
                        <span>AI MARKET INSIGHTS</span>
                        <h3>${escapeHTML(crop.name)} Analysis</h3>
                    </div>
                </div>

                <div class="insights-grid">

                    <div>
                        <span>Season</span>
                        <strong>${crop.season}</strong>
                    </div>

                    <div>
                        <span>Quantity</span>
                        <strong>${crop.quantity} kg</strong>
                    </div>

                    <div>
                        <span>Predicted Demand</span>
                        <strong>${data.predicted_demand}%</strong>
                    </div>

                    <div>
                        <span>Suggested Price</span>
                        <strong>₹${data.suggested_price} / kg</strong>
                    </div>

                </div>

                <p class="insights-note">
                    AI prediction based on the current prototype market dataset.
                </p>

            </div>
        `;
    })
    .catch(error => {

        console.error(error);

        result.innerHTML = `
            <div class="farmer-insights-card">
                <h3>AI Market Insights</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    });
}
function openFarmerOrdersPanel() {

    const savedOrder =
        localStorage.getItem("agriDirectOrder");

    const panel = document.createElement("div");

    panel.id = "farmerOrdersPanel";

    if (!savedOrder) {

        panel.innerHTML = `
            <div class="farmer-orders-overlay">

                <div class="farmer-orders-card">

                    <div class="farmer-orders-header">

                        <div>
                            <p class="dashboard-tag">
                                FARMER PORTAL
                            </p>

                            <h2>Farmer Orders</h2>

                            <p>
                                View orders received for your crops.
                            </p>
                        </div>

                        <button
                            type="button"
                            class="dashboard-close"
                            onclick="closeFarmerOrdersPanel()"
                        >
                            ×
                        </button>

                    </div>

                    <div class="farmer-order-item">
                        <p>
                            No consumer orders yet.
                        </p>
                    </div>

                </div>

            </div>
        `;

        document.body.appendChild(panel);

        return;
    }

    const order =
        JSON.parse(savedOrder);

    panel.innerHTML = `
        <div class="farmer-orders-overlay">

            <div class="farmer-orders-card">

                <div class="farmer-orders-header">

                    <div>
                        <p class="dashboard-tag">
                            FARMER PORTAL
                        </p>

                        <h2>Farmer Orders</h2>

                        <p>
                            View orders received from consumers.
                        </p>
                    </div>

                    <button
                        type="button"
                        class="dashboard-close"
                        onclick="closeFarmerOrdersPanel()"
                    >
                        ×
                    </button>

                </div>

                <div class="farmer-order-item">

                    <div>
                        <span>ORDER ID</span>
                        <strong>${order.orderId}</strong>
                    </div>

                    <div>
                        <span>PRODUCT</span>
                        <strong>${order.product}</strong>
                    </div>

                    <div>
                        <span>QUANTITY</span>
                        <strong>${order.quantity} kg</strong>
                    </div>

                    <div>
                        <span>PRICE</span>
                        <strong>₹${order.price} / kg</strong>
                    </div>

                    <div>
                        <span>STATUS</span>
                        <strong
                            class="farmer-order-status"
                            id="farmerCurrentStatus"
                        >
                            Confirmed
                        </strong>
                    </div>

                </div>

                <div class="farmer-order-tracking">

                    <h3>Order Status</h3>

                    <div class="farmer-order-status-list">

                        <div class="farmer-status-step active">
                            <span>✓</span>
                            <div>
                                <strong>Confirmed</strong>
                                <p>
                                    Consumer order has been confirmed.
                                </p>
                            </div>
                        </div>

                        <div class="farmer-status-step">
                            <span>2</span>
                            <div>
                                <strong>Preparing</strong>
                                <p>
                                    Farmer is preparing the produce.
                                </p>
                            </div>
                        </div>

                        <div class="farmer-status-step">
                            <span>3</span>
                            <div>
                                <strong>Ready for Pickup</strong>
                                <p>
                                    Produce is ready for collection.
                                </p>
                            </div>
                        </div>

                        <div class="farmer-status-step">
                            <span>4</span>
                            <div>
                                <strong>Picked Up</strong>
                                <p>
                                    Delivery partner has collected the order.
                                </p>
                            </div>
                        </div>

                        <div class="farmer-status-step">
                            <span>5</span>
                            <div>
                                <strong>Delivered</strong>
                                <p>
                                    Order has reached the buyer.
                                </p>
                            </div>
                        </div>

                    </div>

                </div>

            </div>

        </div>
    `;

    document.body.appendChild(panel);

    const statusSteps = panel.querySelectorAll(".farmer-status-step");

    const statusNames = [
        "Confirmed",
        "Preparing",
        "Ready for Pickup",
        "Picked Up",
        "Delivered"
    ];

    let currentStatus = Number(localStorage.getItem("farmerOrderStatus") || 0);

    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className = "add-crop-submit";
    panel.querySelector(".farmer-order-tracking").appendChild(nextButton);

    function showStatus() {
        statusSteps.forEach((step, index) => {
            step.classList.toggle("completed", index < currentStatus);
            step.classList.toggle("active", index === currentStatus);
            step.querySelector("span").textContent =
                index < currentStatus ? "✓" : index === currentStatus ? "●" : index + 1;
        });

        panel.querySelector("#farmerCurrentStatus").textContent = statusNames[currentStatus];

        const done = currentStatus === statusNames.length - 1;
        nextButton.disabled = done;
        nextButton.textContent = done
            ? "Order delivered"
            : "Mark as " + statusNames[currentStatus + 1];
    }

    nextButton.addEventListener("click", () => {
        currentStatus++;
        localStorage.setItem("farmerOrderStatus", currentStatus);
        showStatus();
    });

    showStatus();
}
function closeFarmerOrdersPanel() {

    const panel =
        document.getElementById("farmerOrdersPanel");

    if (panel) {
        panel.remove();
    }
}

loadMarketDemand();