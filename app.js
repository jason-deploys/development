(() => {
  "use strict";

  const employees = [
    ["Olivia Rhye", "Design"],
    ["Phoenix Baker", "Engineering"],
    ["Lana Steiner", "People"],
    ["Demi Wilkinson", "Marketing"],
    ["Drew Cano", "Engineering"],
    ["Natali Craig", "Design"],
    ["Orlando Diggs", "Sales"],
    ["Andi Lane", "Product"],
    ["Kate Morrison", "Finance"],
    ["Alex Morgan", "Engineering"],
    ["Sam Rivera", "Marketing"],
    ["Jordan Lee", "Product"],
    ["Taylor Brooks", "Sales"],
    ["Casey Chen", "Design"],
    ["Morgan Patel", "Finance"],
    ["Riley Johnson", "Engineering"],
    ["Avery Wilson", "People"],
    ["Quinn Davis", "Marketing"],
    ["Cameron Lewis", "Sales"],
    ["Jamie Park", "Product"],
    ["Reese Martin", "Engineering"],
    ["Skyler Adams", "Design"],
    ["Harper Scott", "Finance"],
    ["Rowan Kim", "People"]
  ].map(([name, department], index) => ({
    name,
    department,
    id: `EMP-${String(index + 1).padStart(3, "0")}`,
    initials: name.split(" ").map(part => part[0]).join(""),
    tone: index % 6
  }));

  const byId = id => document.getElementById(id);
  const dateInput = byId("attendance-date");
  const filterButtons = [...document.querySelectorAll(".filter")];
  const pageSize = 8;
  let selectedDate = "";
  let records = [];
  let statusFilter = "all";
  let searchQuery = "";
  let page = 1;

  function localDateKey(date) {
    return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) || localDateKey(date) !== value ? null : date;
  }

  function formatTime(minutes) {
    if (minutes === null) return "—";
    const hour = Math.floor(minutes / 60);
    return `${String(hour % 12 || 12).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
  }

  function formatHours(record) {
    if (record.checkIn === null || record.checkOut === null) return "—";
    const minutes = record.checkOut - record.checkIn;
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
  }

  function buildRecords(key) {
    let seed = 0;
    for (const character of key) {
      seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0;
    }

    return employees.map((employee, index) => {
      const value = (seed % 997 + index * 37) % 100;
      const status = value < 12 ? "absent" : value < 29 ? "late" : "present";
      const checkIn = status === "absent"
        ? null
        : status === "late"
          ? 541 + value % 45
          : 510 + value % 31;
      const checkOut = status === "absent"
        ? null
        : 1020 + (index * 11 + seed % 53) % 61;
      return { ...employee, status, checkIn, checkOut };
    });
  }

  function filteredRecords() {
    return records.filter(record =>
      (statusFilter === "all" || record.status === statusFilter) &&
      `${record.name} ${record.department} ${record.id}`.toLowerCase().includes(searchQuery)
    );
  }

  function appendCell(row, text, className = "") {
    const cell = document.createElement("td");
    cell.textContent = text;
    if (className) cell.className = className;
    row.appendChild(cell);
    return cell;
  }

  function renderTable() {
    const filtered = filteredRecords();
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.max(1, Math.min(page, pageCount));
    const start = (page - 1) * pageSize;
    const fragment = document.createDocumentFragment();

    filtered.slice(start, start + pageSize).forEach(record => {
      const row = document.createElement("tr");
      const employeeCell = document.createElement("td");
      const employee = document.createElement("div");
      employee.className = "employee";

      const avatar = document.createElement("span");
      avatar.className = `avatar tone-${record.tone}`;
      avatar.textContent = record.initials;
      avatar.setAttribute("aria-hidden", "true");

      const details = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = record.name;
      const identifier = document.createElement("small");
      identifier.textContent = record.id;
      details.append(name, identifier);
      employee.append(avatar, details);
      employeeCell.appendChild(employee);
      row.appendChild(employeeCell);

      appendCell(row, record.department, "department");
      appendCell(row, formatTime(record.checkIn), record.status === "late" ? "time late-time" : "time");
      appendCell(row, formatTime(record.checkOut), "time");
      appendCell(row, formatHours(record), "hours");

      const statusCell = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `status-badge ${record.status}`;
      const dot = document.createElement("span");
      dot.className = "status-dot";
      dot.setAttribute("aria-hidden", "true");
      badge.append(dot, document.createTextNode(
        record.status[0].toUpperCase() + record.status.slice(1)
      ));
      statusCell.appendChild(badge);
      row.appendChild(statusCell);
      fragment.appendChild(row);
    });

    byId("attendance-body").replaceChildren(fragment);
    byId("empty-state").hidden = filtered.length !== 0;
    byId("results-label").textContent = filtered.length
      ? `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} employees`
      : "Showing 0 employees";
    byId("page-label").textContent = `Page ${page} of ${pageCount}`;
    byId("previous-page").disabled = page === 1;
    byId("next-page").disabled = page === pageCount;
    byId("export-button").disabled = filtered.length === 0;
  }

  function renderSummary() {
    const counts = { present: 0, absent: 0, late: 0 };
    records.forEach(record => counts[record.status]++);
    byId("total-count").textContent = records.length;
    byId("nav-count").textContent = records.length;
    byId("filter-all").textContent = records.length;

    Object.entries(counts).forEach(([status, count]) => {
      byId(`${status}-count`).textContent = count;
      byId(`filter-${status}`).textContent = count;
    });
  }

  function selectDate(key) {
    const date = parseDate(key);
    if (!date) {
      dateInput.value = selectedDate;
      return;
    }

    selectedDate = key;
    dateInput.value = key;
    records = buildRecords(key);
    page = 1;
    const label = date.toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric", year: "numeric"
    });

    byId("date-caption").textContent = label;
    byId("records-date").textContent = `${label} · Daily attendance`;
    byId("today-button").disabled = key === localDateKey(new Date());
    renderSummary();
    renderTable();
  }

  function shiftDay(amount) {
    const date = parseDate(selectedDate);
    if (!date) return;
    date.setDate(date.getDate() + amount);
    selectDate(localDateKey(date));
  }

  function updateFilterButtons() {
    filterButtons.forEach(button => {
      const selected = button.dataset.status === statusFilter;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  dateInput.addEventListener("change", () => selectDate(dateInput.value));
  byId("previous-day").addEventListener("click", () => shiftDay(-1));
  byId("next-day").addEventListener("click", () => shiftDay(1));
  byId("today-button").addEventListener("click", () => {
    selectDate(localDateKey(new Date()));
  });

  byId("employee-search").addEventListener("input", event => {
    searchQuery = event.target.value.trim().toLowerCase();
    page = 1;
    renderTable();
  });

  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      statusFilter = button.dataset.status;
      page = 1;
      updateFilterButtons();
      renderTable();
    });
  });

  function clearFilters() {
    statusFilter = "all";
    searchQuery = "";
    page = 1;
    byId("employee-search").value = "";
    updateFilterButtons();
    renderTable();
  }

  byId("clear-filters")?.addEventListener("click", clearFilters);
  byId("reset-filters")?.addEventListener("click", clearFilters);

  byId("previous-page").addEventListener("click", () => {
    page--;
    renderTable();
  });

  byId("next-page").addEventListener("click", () => {
    page++;
    renderTable();
  });

  byId("export-button").addEventListener("click", () => {
    const rows = [
      ["Date", "Employee ID", "Employee", "Department", "Check-in", "Check-out", "Hours", "Status"],
      ...filteredRecords().map(record => [
        selectedDate,
        record.id,
        record.name,
        record.department,
        formatTime(record.checkIn),
        formatTime(record.checkOut),
        formatHours(record),
        record.status
      ])
    ];

    const csv = rows.map(row =>
      row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ).join("\r\n");

    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-${selectedDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  byId("today-label").textContent = new Date().toLocaleDateString(undefined, {
    month: "short", day: "numeric", year: "numeric"
  });

  updateFilterButtons();
  selectDate(localDateKey(new Date()));
})();