const $ = (selector) => document.querySelector(selector);
const dialog = $("#appDialog");
const toast = $("#toast");
let toastTimer;
let rideStartedAt = null;
let rideTimer;
let rideSeconds = 0;

$("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
}).format(new Date()).toUpperCase();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function openDialog({ icon = "✳", kicker = "DEMO MODE", title, message, primary = "Got it", secondary = "Close", onPrimary } = {}) {
  $("#dialogIcon").textContent = icon;
  $("#dialogKicker").textContent = kicker;
  $("#dialogTitle").textContent = title;
  $("#dialogMessage").textContent = message;
  $("#dialogPrimary").textContent = primary;
  $("#dialogSecondary").textContent = secondary;
  $("#dialogPrimary").onclick = () => {
    dialog.close();
    onPrimary?.();
  };
  $("#dialogSecondary").onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}

$("#connectButton").addEventListener("click", () => {
  openDialog({
    title: "Connect your helmet",
    message: "This preview is running without Bluetooth hardware. You can explore the dashboard, but live helmet readings are unavailable. BLE scanning will be added when the native mobile layer is configured.",
    primary: "Continue in demo",
    secondary: "Close",
  });
});

$("#sosButton").addEventListener("click", () => {
  openDialog({
    icon: "!",
    kicker: "DEMO ONLY · NO MESSAGE WILL BE SENT",
    title: "Open SOS demo?",
    message: "A real SOS needs a configured account, emergency contacts, location permission, and a backend notification service. None are connected in this frontend preview.",
    primary: "Show demo status",
    secondary: "Cancel",
    onPrimary: () => showToast("Demo only — no emergency request was sent."),
  });
});

$("#rideButton").addEventListener("click", () => {
  if (rideStartedAt === null) {
    rideStartedAt = Date.now();
    $("#rideState").textContent = "Demo ride in progress";
    $("#rideHint").textContent = "Timer only · no GPS route is being recorded";
    $("#rideButtonLabel").textContent = "End demo ride";
    $("#rideButtonIcon").textContent = "■";
    $(".ride-indicator").classList.add("ride-active");
    rideTimer = window.setInterval(() => {
      rideSeconds = Math.floor((Date.now() - rideStartedAt) / 1000);
      const minutes = Math.floor(rideSeconds / 60);
      const seconds = String(rideSeconds % 60).padStart(2, "0");
      $("#rideHint").textContent = `Demo duration ${minutes}:${seconds} · no GPS route`;
    }, 1000);
    showToast("Demo ride started. No data is being saved.");
    return;
  }

  window.clearInterval(rideTimer);
  rideStartedAt = null;
  $("#rideState").textContent = "Ready for your next ride";
  $("#rideHint").textContent = "Helmet connection required for live monitoring";
  $("#rideButtonLabel").textContent = "Start a ride";
  $("#rideButtonIcon").textContent = "▶";
  $(".ride-indicator").classList.remove("ride-active");
  showToast(`Demo ride ended at ${Math.floor(rideSeconds / 60)}:${String(rideSeconds % 60).padStart(2, "0")}. Not saved.`);
});

$("#helpButton").addEventListener("click", () => {
  openDialog({
    title: "How the helmet app works",
    message: "The ESP32 sends sensor updates to a native mobile app over BLE. The app can then show live status and, when configured, send safety events through an internet-connected backend. This page currently uses simulated demo readings only.",
    primary: "Understood",
  });
});

$("#detailsButton").addEventListener("click", () => showToast("Diagnostics will be added in a later step."));
$("#locationButton").addEventListener("click", () => showToast("No location permission or GPS source is configured in this demo."));
$(".map-expand").addEventListener("click", () => showToast("Live map is unavailable until a valid GPS location is connected."));
$(".notification-button").addEventListener("click", () => showToast("There are no notifications in this demo."));

document.querySelectorAll("[data-page]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const page = link.dataset.page;
    if (page === "Profile") {
      window.location.href = "./auth.html";
      return;
    }
    document.querySelectorAll("[data-page]").forEach((item) => item.classList.toggle("active", item.dataset.page === page));
    $("#currentSection").textContent = page === "Home" ? "Overview" : page;
    if (page !== "Home") showToast(`${page} will be built in a later step.`);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

$(".top-avatar").addEventListener("click", () => {
  window.location.href = "./auth.html";
});

// This loop is intentionally illustrative. It never represents connected hardware.
window.setInterval(() => {
  const x = (Math.random() * 0.12 - 0.06);
  const y = (Math.random() * 0.12 - 0.06);
  const z = Math.sqrt(Math.max(0, 1.02 ** 2 - x ** 2 - y ** 2));
  $("#axisX").innerHTML = `${x.toFixed(2)} <small>g</small>`;
  $("#axisY").innerHTML = `${y < 0 ? "−" : ""}${Math.abs(y).toFixed(2)} <small>g</small>`;
  $("#axisZ").innerHTML = `${z.toFixed(2)} <small>g</small>`;
  $("#gForce").textContent = (Math.sqrt(x ** 2 + y ** 2 + z ** 2)).toFixed(2);
  $("#lastUpdate").textContent = "Just now";
}, 3200);
