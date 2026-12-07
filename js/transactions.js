/* FinMate transaction management: CRUD, validation, filtering and rendering. */
(() => {
  "use strict";

  const CATEGORIES = [
    "Food", "Snacks", "Travel", "Stationery", "College Stuff", "Clothes",
    "Friends / Family", "Investment", "Robotics Components", "Subscription", "Miscellaneous"
  ];
  const INCOME_CATEGORIES = ["Salary", "Allowance", "Freelance", "Business", "Gift", "Interest", "Refund", "Cashback", "Other Income"];
  const PAYMENT_MODES = ["UPI", "Cash", "Debit Card", "Credit Card", "Bank Transfer", "Wallet", "Other"];
  const byId = id => document.getElementById(id);
  const escapeHTML = value => window.FinMateUtils.escapeHTML(value ?? "");
  let editingId = null;

  function getTransactions() {
    return window.FinMateStorage.read().transactions || [];
  }

  function sortTransactions(items) {
    return [...items].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }

  function populateOptions() {
    const categoryOptions = '<option value="">All categories</option>' + [...CATEGORIES, ...INCOME_CATEGORIES].map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
    const formCategory = CATEGORIES.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
    const modeOptions = '<option value="">All payment modes</option>' + PAYMENT_MODES.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join("");
    const formModes = PAYMENT_MODES.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join("");
    byId("transactionCategoryFilter").innerHTML = categoryOptions;
    byId("transactionCategory").innerHTML = formCategory;
    byId("transactionModeFilter").innerHTML = modeOptions;
    byId("transactionPaymentMode").innerHTML = formModes;
  }

  function updateCategoryOptions(selectedValue = "") {
    const type = byId("transactionType").value;
    const categories = type === "income" ? INCOME_CATEGORIES : CATEGORIES;
    const options = selectedValue && !categories.includes(selectedValue) ? [...categories, selectedValue] : categories;
    const select = byId("transactionCategory");
    select.innerHTML = options.map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
    select.value = options.includes(selectedValue) ? selectedValue : categories[0];
    byId("transactionCategoryLabel").textContent = type === "income" ? "Income category" : "Expense category";
  }

  function setFormMessage(message = "", isError = false) {
    const el = byId("transactionFormMessage");
    el.textContent = message;
    el.classList.toggle("error-message", isError);
    el.classList.toggle("success-message", Boolean(message) && !isError);
  }

  function openForm(transaction = null) {
    const form = byId("transactionForm");
    editingId = transaction?.id || null;
    form.reset();
    byId("transactionDate").value = transaction?.date || window.FinMateUtils.localISODate();
    byId("transactionType").value = transaction?.type || "expense";
    updateCategoryOptions(transaction?.category || (byId("transactionType").value === "income" ? INCOME_CATEGORIES[0] : CATEGORIES[0]));
    byId("transactionDescription").value = transaction?.description || "";
    byId("transactionAmount").value = transaction ? (transaction.amountPaise / 100).toFixed(2) : "";
    byId("transactionPaymentMode").value = transaction?.paymentMode || "UPI";
    byId("transactionProvider").value = transaction?.paymentProvider || "";
    byId("transactionCashback").value = transaction ? ((transaction.cashbackPaise || 0) / 100).toFixed(2) : "0.00";
    byId("transactionCashbackStatus").value = transaction?.cashbackStatus || "credited";
    byId("cashbackFields").hidden = byId("transactionType").value !== "expense";
    byId("transactionFormTitle").textContent = editingId ? "Edit transaction" : "Add transaction";
    byId("transactionSaveButton").textContent = editingId ? "Save changes" : "Save transaction";
    setFormMessage();
    byId("transactionFormPanel").hidden = false;
    byId("transactionFormPanel").scrollIntoView({ behavior: "smooth", block: "start" });
    byId("transactionDescription").focus();
  }

  function closeForm() {
    byId("transactionFormPanel").hidden = true;
    byId("transactionForm").reset();
    editingId = null;
    setFormMessage();
  }

  function readForm() {
    const amountRaw = byId("transactionAmount").value.trim();
    const cashbackRaw = byId("transactionCashback").value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(amountRaw) || Number(amountRaw) <= 0) {
      throw new Error("Enter a valid amount greater than ₹0.00, with up to two decimal places.");
    }
    if (cashbackRaw && (!/^\d+(\.\d{1,2})?$/.test(cashbackRaw) || Number(cashbackRaw) < 0)) {
      throw new Error("Enter a valid cashback amount with up to two decimal places.");
    }
    const type = byId("transactionType").value;
    const cashbackPaise = type === "expense" ? window.FinMateUtils.toPaise(cashbackRaw || "0") : 0;
    const amountPaise = window.FinMateUtils.toPaise(amountRaw);
    if (cashbackPaise > amountPaise) throw new Error("Cashback cannot be greater than the transaction amount.");
    const description = byId("transactionDescription").value.trim();
    const date = byId("transactionDate").value;
    if (!date) throw new Error("Choose a transaction date.");
    return {
      date,
      type,
      category: byId("transactionCategory").value,
      description,
      amountPaise,
      paymentMode: byId("transactionPaymentMode").value,
      paymentProvider: byId("transactionProvider").value.trim(),
      cashbackPaise,
      cashbackStatus: cashbackPaise > 0 ? byId("transactionCashbackStatus").value : "none"
    };
  }

  function saveTransaction(event) {
    event.preventDefault();
    let values;
    try { values = readForm(); }
    catch (error) { setFormMessage(error.message, true); return; }

    const now = new Date().toISOString();
    const data = window.FinMateStorage.read();
    if (editingId) {
      const index = data.transactions.findIndex(item => item.id === editingId);
      if (index === -1) { setFormMessage("This transaction no longer exists. Refresh the list and try again.", true); return; }
      data.transactions[index] = { ...data.transactions[index], ...values, updatedAt: now };
    } else {
      data.transactions.push({ id: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, ...values, createdAt: now });
    }
    if (!window.FinMateStorage.write(data)) {
      setFormMessage("Could not save this transaction. Check browser storage availability.", true);
      return;
    }
    closeForm();
    render();
    window.FinMateApp?.renderSnapshot();
  }

  function editTransaction(id) {
    const transaction = getTransactions().find(item => item.id === id);
    if (transaction) openForm(transaction);
  }

  function deleteTransaction(id) {
    const transaction = getTransactions().find(item => item.id === id);
    if (!transaction) return;
    if (!window.confirm(`Delete “${transaction.description || transaction.category || "this transaction"}”? This cannot be undone.`)) return;
    const data = window.FinMateStorage.read();
    data.transactions = data.transactions.filter(item => item.id !== id);
    if (!window.FinMateStorage.write(data)) {
      window.alert("Could not delete this transaction. Check browser storage availability.");
      return;
    }
    render();
    window.FinMateApp?.renderSnapshot();
  }

  function filteredTransactions() {
    const search = byId("transactionSearch").value.trim().toLowerCase();
    const type = byId("transactionTypeFilter").value;
    const category = byId("transactionCategoryFilter").value;
    const mode = byId("transactionModeFilter").value;
    const provider = byId("transactionProviderFilter").value;
    const from = byId("transactionDateFrom").value;
    const to = byId("transactionDateTo").value;
    return sortTransactions(getTransactions()).filter(t => {
      const haystack = [t.description, t.category, t.paymentMode, t.paymentProvider, t.type].join(" ").toLowerCase();
      return (!search || haystack.includes(search)) && (!type || t.type === type) &&
        (!category || t.category === category) && (!mode || t.paymentMode === mode) &&
        (!provider || (t.paymentProvider || "") === provider) &&
        (!from || t.date >= from) && (!to || t.date <= to);
    });
  }

  function render() {
    const items = filteredTransactions();
    const tbody = byId("transactionsTableBody");
    const providerSelect = byId("transactionProviderFilter");
    const selectedProvider = providerSelect.value;
    const providers = [...new Set(getTransactions().map(t => (t.paymentProvider || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    providerSelect.innerHTML = '<option value="">All providers</option>' + providers.map(value => `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`).join("");
    providerSelect.value = providers.includes(selectedProvider) ? selectedProvider : "";
    byId("transactionResultCount").textContent = `${items.length} ${items.length === 1 ? "transaction" : "transactions"}`;
    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No matching transactions. Try changing your filters or add a transaction.</td></tr>';
      return;
    }
    tbody.innerHTML = items.map(t => {
      const safeType = t.type === "income" ? "income" : "expense";
      const typeLabel = safeType === "income" ? "Income" : "Expense";
      const amountClass = safeType === "income" ? "amount-income" : "amount-expense";
      const sign = safeType === "income" ? "+" : "−";
      const provider = t.paymentProvider ? `<small class="table-subtext">${escapeHTML(t.paymentProvider)}</small>` : "";
      const date = new Date(`${t.date}T00:00:00`);
      const dateLabel = Number.isNaN(date.getTime()) ? escapeHTML(t.date) : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
      return `<tr>
        <td>${dateLabel}</td>
        <td><span class="type-pill ${safeType}">${typeLabel}</span></td>
        <td>${escapeHTML(t.category)}</td>
        <td><strong class="table-description">${escapeHTML(t.description || "No description")}</strong>${provider}</td>
        <td class="${amountClass}">${sign}${window.FinMateUtils.formatINR(t.amountPaise)}</td>
        <td>${escapeHTML(t.paymentMode || "—")}${provider ? "" : ""}</td>
        <td><div class="row-actions"><button type="button" class="table-action" data-action="edit" data-id="${escapeHTML(t.id)}" aria-label="Edit ${escapeHTML(t.description || t.category || "transaction")}">Edit</button><button type="button" class="table-action delete-action" data-action="delete" data-id="${escapeHTML(t.id)}" aria-label="Delete ${escapeHTML(t.description || t.category || "transaction")}">Delete</button></div></td>
      </tr>`;
    }).join("");
  }

  function bindEvents() {
    byId("transactionsAddButton").addEventListener("click", () => openForm());
    byId("quickAddButton").addEventListener("click", () => { location.hash = "#transactions"; openForm(); });
    byId("transactionForm").addEventListener("submit", saveTransaction);
    byId("transactionCancelButton").addEventListener("click", closeForm);
    ["transactionSearch", "transactionTypeFilter", "transactionCategoryFilter", "transactionModeFilter", "transactionProviderFilter", "transactionDateFrom", "transactionDateTo"].forEach(id => {
      byId(id).addEventListener(id === "transactionSearch" ? "input" : "change", render);
    });
    byId("transactionClearFilters").addEventListener("click", () => {
      ["transactionSearch", "transactionTypeFilter", "transactionCategoryFilter", "transactionModeFilter", "transactionProviderFilter", "transactionDateFrom", "transactionDateTo"].forEach(id => { byId(id).value = ""; });
      render();
    });
    byId("transactionsTableBody").addEventListener("click", event => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;
      if (button.dataset.action === "edit") editTransaction(button.dataset.id);
      if (button.dataset.action === "delete") deleteTransaction(button.dataset.id);
    });
    byId("transactionType").addEventListener("change", () => {
      const isExpense = byId("transactionType").value === "expense";
      byId("cashbackFields").hidden = !isExpense;
      updateCategoryOptions();
    });
  }

  function init() {
    populateOptions();
    bindEvents();
    render();
  }

  window.FinMateTransactions = Object.freeze({ init, render, openForm, closeForm, categories: CATEGORIES, incomeCategories: INCOME_CATEGORIES, paymentModes: PAYMENT_MODES });
})();
