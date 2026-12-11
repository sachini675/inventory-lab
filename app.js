const state = {
  devices: [],
  editingId: null
};

const $ = (id) => document.getElementById(id);

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupForms();
  setupSearch();
  setupModal();
  setupDates();
  loadDashboard();
  loadDevices();
  loadMaintenance();
});

function setupNavigation() {
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => showPage(btn.dataset.page));
  });

  document.querySelectorAll("[data-page-link]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      showPage(btn.dataset.pageLink);
    });
  });

  $("mobileMenu").addEventListener("click", () => {
    document.querySelector(".sidebar").classList.toggle("open");
  });
}

function showPage(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
  const target = $(`page-${page}`);
  if (target) target.classList.add("active-page");

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });

  document.querySelector(".sidebar").classList.remove("open");

  if (page === "inventory") loadDevices();
  if (page === "maintenance") loadMaintenance();
  if (page === "layout") renderFullLayout();
  if (page === "reports") loadDashboard();
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

async function loadDashboard() {
  try {
    const data = await api("/api/dashboard");

    $("totalItems").textContent = data.stats.total || 0;
    $("workingItems").textContent = data.stats.working || 0;
    $("repairItems").textContent = data.stats.repair || 0;
    $("damagedItems").textContent = data.stats.damaged_missing || 0;

    $("reportTotal").textContent = data.stats.total || 0;
    $("reportWorking").textContent = data.stats.working || 0;
    $("reportRepair").textContent = data.stats.repair || 0;
    $("reportDamaged").textContent = data.stats.damaged_missing || 0;

    renderCategories(data.categories);
    renderReportCategories(data.categories);

    const devices = await api("/api/devices");
    state.devices = devices;
    renderRecent(devices.slice(0, 10));
    renderMiniLayout(devices);
  } catch (error) {
    showToast(error.message);
  }
}

async function loadDevices() {
  try {
    const search = $("inventorySearch")?.value || "";
    const devices = await api(`/api/devices?search=${encodeURIComponent(search)}`);
    state.devices = devices;
    renderInventory(devices);
  } catch (error) {
    showToast(error.message);
  }
}

function renderRecent(devices) {
  const tbody = $("recentTable");
  tbody.innerHTML = "";

  if (!devices.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty">No devices found.</td></tr>`;
    return;
  }

  devices.forEach(device => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><span class="id-link">${escapeHtml(device.inventory_code)}</span></td>
      <td>${escapeHtml(device.device_type)}</td>
      <td>${escapeHtml(device.brand || "-")} ${escapeHtml(device.model || "")}</td>
      <td>${escapeHtml(device.location || "-")}</td>
      <td>${statusBadge(device.status)}</td>
      <td><button class="view-btn" onclick="viewDevice(${device.id})">View</button></td>
    `;
    tbody.appendChild(row);
  });
}

function renderInventory(devices) {
  const filter = $("statusFilter")?.value || "";
  const tbody = $("inventoryTable");

  const filtered = filter
    ? devices.filter(d => d.status === filter)
    : devices;

  tbody.innerHTML = "";

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="8">No matching devices.</td></tr>`;
    return;
  }

  filtered.forEach(device => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td><span class="id-link">${escapeHtml(device.inventory_code)}</span></td>
      <td>${escapeHtml(device.device_type)}</td>
      <td>${escapeHtml(device.device_name)}</td>
      <td>${escapeHtml(device.brand || "-")}</td>
      <td>${escapeHtml(device.location || "-")}</td>
      <td>${escapeHtml(device.position_name || "-")}</td>
      <td>${statusBadge(device.status)}</td>
      <td>
        <button class="view-btn" onclick="viewDevice(${device.id})">View</button>
        <button class="view-btn" onclick="editDevice(${device.id})">Edit</button>
        <button class="view-btn" onclick="deleteDevice(${device.id})">Delete</button>
      </td>
    `;

    tbody.appendChild(row);
  });
}

function statusBadge(status) {
  const cls = {
    "Working": "status-working",
    "Under Repair": "status-repair",
    "Damaged": "status-damaged",
    "Missing": "status-missing"
  }[status] || "status-working";

  return `<span class="status ${cls}">${escapeHtml(status)}</span>`;
}

function setupSearch() {
  $("dashboardSearchBtn").addEventListener("click", () => {
    $("inventorySearch").value = $("dashboardSearch").value;
    showPage("inventory");
    loadDevices();
  });

  $("dashboardSearch").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("dashboardSearchBtn").click();
  });

  $("inventorySearch").addEventListener("input", debounce(loadDevices, 250));
  $("statusFilter").addEventListener("change", loadDevices);

  $("clearFilters").addEventListener("click", () => {
    $("inventorySearch").value = "";
    $("statusFilter").value = "";
    loadDevices();
  });
}

function setupForms() {
  $("deviceForm").addEventListener("submit", saveDevice);
  $("cancelForm").addEventListener("click", resetDeviceForm);

  $("newMaintenanceBtn").addEventListener("click", async () => {
    $("maintenanceFormPanel").classList.remove("hidden");
    await fillMaintenanceDevices();
  });

  $("cancelMaintenance").addEventListener("click", () => {
    $("maintenanceFormPanel").classList.add("hidden");
  });

  $("maintenanceForm").addEventListener("submit", saveMaintenance);

  $("printReport").addEventListener("click", () => window.print());
}

async function saveDevice(e) {
  e.preventDefault();

  const id = $("deviceId").value;

  const payload = {
    inventory_code: $("inventory_code").value.trim(),
    device_type: $("device_type").value,
    device_name: $("device_name").value.trim(),
    brand: $("brand").value.trim(),
    model: $("model").value.trim(),
    serial_number: $("serial_number").value.trim(),
    location: $("location").value.trim(),
    position_name: $("position_name").value.trim(),
    status: $("status").value,
    item_condition: $("item_condition").value,
    remarks: $("remarks").value.trim()
  };

  try {
    if (id) {
      await api(`/api/devices/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showToast("Device updated successfully.");
    } else {
      await api("/api/devices", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast("Device added successfully.");
    }

    resetDeviceForm();
    await loadDashboard();
    showPage("inventory");
    await loadDevices();
  } catch (error) {
    showToast(error.message);
  }
}

async function viewDevice(id) {
  try {
    const device = await api(`/api/devices/${id}`);

    $("detailsContent").innerHTML = `
      <div class="details-header">
        <div class="details-icon">▣</div>
        <div>
          <h2>${escapeHtml(device.inventory_code)}</h2>
          <p>${escapeHtml(device.device_name)}</p>
        </div>
      </div>

      <div class="details-grid">
        ${detail("Device Type", device.device_type)}
        ${detail("Brand", device.brand)}
        ${detail("Model", device.model)}
        ${detail("Serial Number", device.serial_number)}
        ${detail("Location", device.location)}
        ${detail("Position", device.position_name)}
        ${detail("Status", device.status)}
        ${detail("Condition", device.item_condition)}
        ${detail("Created", formatDateTime(device.created_at))}
        ${detail("Remarks", device.remarks)}
      </div>
    `;

    $("detailsModal").classList.add("open");
  } catch (error) {
    showToast(error.message);
  }
}

function detail(label, value) {
  return `
    <div class="detail">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "-")}</strong>
    </div>
  `;
}

async function editDevice(id) {
  try {
    const d = await api(`/api/devices/${id}`);

    $("deviceId").value = d.id;
    $("inventory_code").value = d.inventory_code;
    $("device_type").value = d.device_type;
    $("device_name").value = d.device_name;
    $("brand").value = d.brand || "";
    $("model").value = d.model || "";
    $("serial_number").value = d.serial_number || "";
    $("location").value = d.location || "";
    $("position_name").value = d.position_name || "";
    $("status").value = d.status;
    $("item_condition").value = d.item_condition;
    $("remarks").value = d.remarks || "";

    $("formTitle").textContent = "Edit Device";
    $("saveBtn").textContent = "✓ Update Device";
    showPage("add");
  } catch (error) {
    showToast(error.message);
  }
}

async function deleteDevice(id) {
  const device = state.devices.find(d => d.id === id);
  if (!device) return;

  if (!confirm(`Delete ${device.inventory_code}? This cannot be undone.`)) return;

  try {
    await api(`/api/devices/${id}`, { method: "DELETE" });
    showToast("Device deleted.");
    await loadDashboard();
    await loadDevices();
  } catch (error) {
    showToast(error.message);
  }
}

function resetDeviceForm() {
  $("deviceForm").reset();
  $("deviceId").value = "";
  $("location").value = "Computer Lab 01";
  $("item_condition").value = "Good";
  $("status").value = "Working";
  $("formTitle").textContent = "Add New Device";
  $("saveBtn").textContent = "＋ Save Device";
}

function setupModal() {
  $("closeModal").addEventListener("click", closeModal);

  $("detailsModal").addEventListener("click", (e) => {
    if (e.target === $("detailsModal")) closeModal();
  });
}

function closeModal() {
  $("detailsModal").classList.remove("open");
}

async function loadMaintenance() {
  try {
    const rows = await api("/api/maintenance");
    const tbody = $("maintenanceTable");

    tbody.innerHTML = "";

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="6">No maintenance records yet.</td></tr>`;
      return;
    }

    rows.forEach(row => {
      tbody.innerHTML += `
        <tr>
          <td><span class="id-link">${escapeHtml(row.inventory_code)}</span></td>
          <td>${escapeHtml(row.device_name)}</td>
          <td>${escapeHtml(row.problem)}</td>
          <td>${escapeHtml(row.reported_date)}</td>
          <td>Rs. ${Number(row.cost || 0).toFixed(2)}</td>
          <td>${escapeHtml(row.status)}</td>
        </tr>
      `;
    });
  } catch (error) {
    showToast(error.message);
  }
}

async function fillMaintenanceDevices() {
  const devices = await api("/api/devices");
  $("maintenance_device").innerHTML = devices.map(d =>
    `<option value="${d.id}">${escapeHtml(d.inventory_code)} - ${escapeHtml(d.device_name)}</option>`
  ).join("");

  $("reported_date").value = new Date().toISOString().slice(0, 10);
}

async function saveMaintenance(e) {
  e.preventDefault();

  const payload = {
    device_id: $("maintenance_device").value,
    problem: $("problem").value.trim(),
    repair_action: $("repair_action").value.trim(),
    cost: $("cost").value,
    reported_date: $("reported_date").value,
    status: $("maintenance_status").value
  };

  try {
    await api("/api/maintenance", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    showToast("Maintenance record saved.");
    $("maintenanceForm").reset();
    $("maintenanceFormPanel").classList.add("hidden");
    await loadMaintenance();
    await loadDashboard();
  } catch (error) {
    showToast(error.message);
  }
}

function renderMiniLayout(devices) {
  const computers = devices
    .filter(d => d.device_type === "Computer")
    .slice(0, 12);

  $("miniLayout").innerHTML = computers.length
    ? computers.map(layoutItem).join("")
    : "<p>No computers added.</p>";
}

function renderFullLayout() {
  const computers = state.devices
    .filter(d => d.device_type === "Computer")
    .slice(0, 30);

  $("fullLayout").innerHTML = computers.length
    ? computers.map(layoutItem).join("")
    : "<p>No computers added.</p>";
}

function layoutItem(device) {
  const cls =
    device.status === "Working" ? "working" :
    device.status === "Under Repair" ? "repair" : "damaged";

  return `
    <div class="layout-item ${cls}" title="${escapeHtml(device.position_name || "")}">
      <span class="pc-icon">▣</span>
      ${escapeHtml(device.inventory_code)}
    </div>
  `;
}

function renderCategories(categories) {
  const icons = {
    Computer: "▣",
    Monitor: "▣",
    Printer: "▤",
    Projector: "▣",
    "Network Switch": "⌁",
    Router: "◉",
    Keyboard: "⌨",
    Mouse: "⌁",
    UPS: "▣"
  };

  $("categoryCards").innerHTML = categories.map(c => `
    <div class="category-card">
      <div class="cat-icon">${icons[c.device_type] || "⚙"}</div>
      <span>${escapeHtml(c.device_type)}</span>
      <strong>${c.count}</strong>
    </div>
  `).join("");
}

function renderReportCategories(categories) {
  $("reportCategories").innerHTML = categories.map(c => `
    <div class="category-card">
      <div class="cat-icon">▣</div>
      <span>${escapeHtml(c.device_type)}</span>
      <strong>${c.count}</strong>
    </div>
  `).join("");
}

function setupDates() {
  function update() {
    const now = new Date();
    $("today").textContent = now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    $("clock").textContent = now.toLocaleTimeString();
  }

  update();
  setInterval(update, 1000);
}

function formatDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

window.viewDevice = viewDevice;
window.editDevice = editDevice;
window.deleteDevice = deleteDevice;
