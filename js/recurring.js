
/* FinMate recurring schedule management */
(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const escapeHTML = value => window.FinMateUtils.escapeHTML(value ?? "");

  let editingId = null;

  const FREQUENCY_LABELS = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly"
  };

  function getRules() {
    return window.FinMateStorage.read().recurringRules || [];
  }

  function setFormMessage(message = "", isError = false) {
    const element = byId("recurringFormMessage");
    element.textContent = message;
    element.classList.toggle("error-message", isError);
    element.classList.toggle("success-message", Boolean(message) && !isError);
  }

  function updateCategoryOptions(selectedValue = "") {
    const type = byId("recurringType").value;
    const categories = type === "income"
      ? window.FinMateTransactions.incomeCategories
      : window.FinMateTransactions.categories;

    byId("recurringCategory").innerHTML = categories
      .map(category =>
        `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
      )
      .join("");

    byId("recurringCategory").value =
      categories.includes(selectedValue) ? selectedValue : categories[0];
  }

  function populateOptions() {
    byId("recurringPaymentMode").innerHTML =
      window.FinMateTransactions.paymentModes
        .map(mode =>
          `<option value="${escapeHTML(mode)}">${escapeHTML(mode)}</option>`
        )
        .join("");

    updateCategoryOptions();
  }

  function openForm(rule = null) {
    editingId = rule?.id || null;

    byId("recurringForm").reset();

    byId("recurringType").value = rule?.type || "expense";
    updateCategoryOptions(rule?.category || "");

    byId("recurringAmount").value = rule
      ? (rule.amountPaise / 100).toFixed(2)
      : "";

    byId("recurringFrequency").value = rule?.frequency || "monthly";
    byId("recurringStartDate").value =
      rule?.startDate || window.FinMateUtils.localISODate();

    byId("recurringEndDate").value = rule?.endDate || "";
    byId("recurringPaymentMode").value = rule?.paymentMode || "UPI";
    byId("recurringProvider").value = rule?.paymentProvider || "";
    byId("recurringDescription").value = rule?.description || "";

    byId("recurringFormTitle").textContent =
      editingId ? "Edit recurring schedule" : "Add recurring schedule";

    byId("recurringSaveButton").textContent =
      editingId ? "Save changes" : "Save schedule";

    setFormMessage();

    byId("recurringFormPanel").hidden = false;
    byId("recurringFormPanel").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    byId("recurringAmount").focus();
  }

  function closeForm() {
    byId("recurringFormPanel").hidden = true;
    byId("recurringForm").reset();
    editingId = null;
    setFormMessage();
  }

  function readForm() {
    const type = byId("recurringType").value;
    const amountRaw = byId("recurringAmount").value.trim();
    const startDate = byId("recurringStartDate").value;
    const endDate = byId("recurringEndDate").value;

    if (!/^\d+(\.\d{1,2})?$/.test(amountRaw) || Number(amountRaw) <= 0) {
      throw new Error("Enter a valid amount greater than ₹0.00, with up to two decimal places.");
    }

    if (!startDate) {
      throw new Error("Choose the first due date.");
    }

    if (endDate && endDate < startDate) {
      throw new Error("The end date cannot be earlier than the first due date.");
    }

    const categories = type === "income"
      ? window.FinMateTransactions.incomeCategories
      : window.FinMateTransactions.categories;

    const category = byId("recurringCategory").value;

    if (!categories.includes(category)) {
      throw new Error("Choose a valid category.");
    }

    return {
      type,
      category,
      description: byId("recurringDescription").value.trim(),
      amountPaise: window.FinMateUtils.toPaise(amountRaw),
      frequency: byId("recurringFrequency").value,
      startDate,
      endDate,
      paymentMode: byId("recurringPaymentMode").value,
      paymentProvider: byId("recurringProvider").value.trim()
    };
  }

  function saveSchedule(event) {
    event.preventDefault();

    let values;

    try {
      values = readForm();
    } catch (error) {
      setFormMessage(error.message, true);
      return;
    }

    const data = window.FinMateStorage.read();
    data.recurringRules = data.recurringRules || [];

    const now = new Date().toISOString();

    if (editingId) {
      const index = data.recurringRules.findIndex(rule => rule.id === editingId);

      if (index === -1) {
        setFormMessage("This schedule no longer exists. Refresh and try again.", true);
        return;
      }

      const existing = data.recurringRules[index];

      const scheduleChanged =
        existing.startDate !== values.startDate ||
        existing.frequency !== values.frequency;

        data.recurringRules[index] = {
        ...existing,
        ...values,
        nextDueDate: scheduleChanged
            ? values.startDate
            : existing.nextDueDate || values.startDate,
        generatedDates: existing.generatedDates || [],
        updatedAt: now
        };
    } else {
      const id = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      data.recurringRules.push({
        id,
        ...values,
        nextDueDate: values.startDate,
        active: true,
        createdAt: now,
        updatedAt: now
      });
    }

    if (!window.FinMateStorage.write(data)) {
      setFormMessage("Could not save this schedule. Check browser storage availability.", true);
      return;
    }

    closeForm();
    render();
  }

  function editSchedule(id) {
    const rule = getRules().find(item => item.id === id);
    if (rule) openForm(rule);
  }

  function deleteSchedule(id) {
    const rule = getRules().find(item => item.id === id);
    if (!rule) return;

    const name = rule.description || rule.category || "this schedule";

    if (!window.confirm(`Delete "${name}"? Existing transactions will not be deleted.`)) {
      return;
    }

    const data = window.FinMateStorage.read();

    data.recurringRules = (data.recurringRules || [])
      .filter(item => item.id !== id);

    if (!window.FinMateStorage.write(data)) {
      window.alert("Could not delete this schedule. Check browser storage availability.");
      return;
    }

    render();
  }

  function toggleSchedule(id) {
    const data = window.FinMateStorage.read();
    const rule = (data.recurringRules || []).find(item => item.id === id);

    if (!rule) return;

    rule.active = !rule.active;
    rule.updatedAt = new Date().toISOString();

    if (!window.FinMateStorage.write(data)) {
      window.alert("Could not update this schedule. Check browser storage availability.");
      return;
    }

    render();
  }

  function formatDate(dateValue) {
    if (!dateValue) return "Not set";

    const date = new Date(`${dateValue}T00:00:00`);

    if (Number.isNaN(date.getTime())) return escapeHTML(dateValue);

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function render() {
    const rules = getRules();
    const tbody = byId("recurringTableBody");

    byId("recurringCount").textContent =
      `${rules.length} ${rules.length === 1 ? "schedule" : "schedules"}`;

    if (!rules.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="table-empty">
            No recurring schedules yet. Select "Add schedule" to create one.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = [...rules]
      .sort((a, b) => String(a.nextDueDate).localeCompare(String(b.nextDueDate)))
      .map(rule => {
        const status = rule.active ? "active" : "paused";
        const statusLabel = rule.active ? "Active" : "Paused";
        const typeLabel = rule.type === "income" ? "Income" : "Expense";
        const amountSign = rule.type === "income" ? "+" : "−";
        const amountClass = rule.type === "income" ? "amount-income" : "amount-expense";

        return `
          <tr>
            <td>
              <div class="recurring-description">
                <strong>${escapeHTML(rule.description || rule.category)}</strong>
                <small>${escapeHTML(rule.category)}</small>
              </div>
            </td>
            <td>${typeLabel}</td>
            <td class="${amountClass}">
              ${amountSign}${window.FinMateUtils.formatINR(rule.amountPaise)}
            </td>
            <td>${FREQUENCY_LABELS[rule.frequency] || escapeHTML(rule.frequency)}</td>
            <td>${formatDate(rule.nextDueDate)}</td>
            <td>
              <span class="recurring-status ${status}">${statusLabel}</span>
            </td>
            <td>
              <div class="recurring-actions">
                <button
                  type="button"
                  class="recurring-action"
                  data-action="edit"
                  data-id="${escapeHTML(rule.id)}"
                >Edit</button>
                <button
                  type="button"
                  class="recurring-action"
                  data-action="toggle"
                  data-id="${escapeHTML(rule.id)}"
                >${rule.active ? "Pause" : "Resume"}</button>
                <button
                  type="button"
                  class="recurring-action delete"
                  data-action="delete"
                  data-id="${escapeHTML(rule.id)}"
                >Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function bindEvents() {
    byId("recurringAddButton").addEventListener("click", () => openForm());

    byId("recurringCancelButton").addEventListener("click", closeForm);

    byId("recurringForm").addEventListener("submit", saveSchedule);

    byId("recurringType").addEventListener("change", () => {
      updateCategoryOptions();
    });

    byId("recurringTableBody").addEventListener("click", event => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;

      const id = button.dataset.id;

      if (button.dataset.action === "edit") editSchedule(id);
      if (button.dataset.action === "toggle") toggleSchedule(id);
      if (button.dataset.action === "delete") deleteSchedule(id);
    });
  }


  // Convert a YYYY-MM-DD date into a UTC Date object.
  function parseISODate(value) {
    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new Error(`Invalid schedule date: ${value}`);
    }

    return date;
  }

  function toISODate(date) {
    return date.toISOString().slice(0, 10);
  }

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  }

  // Calculate the next date while preserving the original calendar day.
  function getNextDueDate(rule, currentDueDate) {
    const current = parseISODate(currentDueDate);
    const anchor = parseISODate(rule.startDate);

    if (rule.frequency === "daily") {
      current.setUTCDate(current.getUTCDate() + 1);
      return toISODate(current);
    }

    if (rule.frequency === "weekly") {
      current.setUTCDate(current.getUTCDate() + 7);
      return toISODate(current);
    }

    if (rule.frequency === "monthly") {
      const year = current.getUTCFullYear();
      const month = current.getUTCMonth() + 1;
      const day = Math.min(
        anchor.getUTCDate(),
        daysInMonth(year, month)
      );

      return toISODate(new Date(Date.UTC(year, month, day)));
    }

    if (rule.frequency === "yearly") {
      const year = current.getUTCFullYear() + 1;
      const month = anchor.getUTCMonth();
      const day = Math.min(
        anchor.getUTCDate(),
        daysInMonth(year, month)
      );

      return toISODate(new Date(Date.UTC(year, month, day)));
    }

    throw new Error(`Unsupported frequency: ${rule.frequency}`);
  }

  // Generate every due occurrence for all active schedules.
  function processDueTransactions() {
    const data = window.FinMateStorage.read();
    data.transactions = data.transactions || [];
    data.recurringRules = data.recurringRules || [];

    const today = window.FinMateUtils.localISODate();
    const now = new Date().toISOString();

    let changed = false;

    for (const rule of data.recurringRules) {
      if (!rule.active) continue;

      if (!rule.startDate || !rule.frequency || !rule.id) continue;

      let dueDate = rule.nextDueDate || rule.startDate;

      if (!rule.generatedDates) {
        rule.generatedDates = [];
      }

      let generatedCount = 0;

      while (
        dueDate <= today &&
        (!rule.endDate || dueDate <= rule.endDate)
      ) {
        if (generatedCount >= 10000) {
          console.error("Recurring generation limit reached:", rule.id);
          break;
        }

        const alreadyGenerated =
          rule.generatedDates.includes(dueDate);

        const transactionId =
          `txn_recurring_${rule.id}_${dueDate}`;

        const alreadyExists = data.transactions.some(transaction =>
          transaction.id === transactionId ||
          (
            transaction.recurringRuleId === rule.id &&
            transaction.recurringDate === dueDate
          )
        );

        if (!alreadyGenerated && !alreadyExists) {
          data.transactions.push({
            id: transactionId,
            date: dueDate,
            type: rule.type,
            category: rule.category,
            description: rule.description || "",
            amountPaise: rule.amountPaise,
            paymentMode: rule.paymentMode,
            paymentProvider: rule.paymentProvider || "",
            cashbackPaise: 0,
            cashbackStatus: "none",
            createdAt: now,
            recurringRuleId: rule.id,
            recurringDate: dueDate,
            isRecurring: true
          });
        }

        if (!alreadyGenerated) {
          rule.generatedDates.push(dueDate);
        }

        dueDate = getNextDueDate(rule, dueDate);
        generatedCount++;
        changed = true;
      }

      if (rule.nextDueDate !== dueDate) {
        rule.nextDueDate = dueDate;
        rule.updatedAt = now;
        changed = true;
      }
    }

    if (changed) {
      const saved = window.FinMateStorage.write(data);

      if (!saved) {
        console.error("FinMate could not save generated recurring transactions.");
        return false;
      }
    }

    return changed;
  }


  function init() {
    populateOptions();
    bindEvents();
    render();
  }

  window.FinMateRecurring = Object.freeze({
    init,
    render,
    processDueTransactions
    });
})();
