(() => {
  "use strict";
  const pages = ["dashboard", "transactions", "history", "recurring", "settings"];
  let expenseChart = null;

  function applyTheme(theme) {
    const safeTheme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = safeTheme;
    const data = window.FinMateStorage.read();
    if (data.settings.theme !== safeTheme) {
      data.settings.theme = safeTheme;
      window.FinMateStorage.write(data);
    }
    const select = document.getElementById("themeSelect");
    if (select) select.value = safeTheme;
    const toggle = document.getElementById("themeToggle");
    if (toggle) {
      toggle.setAttribute(
        "aria-checked",
        String(safeTheme === "dark")
      );

      toggle.setAttribute(
        "aria-label",
        `Switch to ${safeTheme === "dark" ? "light" : "dark"} theme`
      );
    }
  }

  function navigate() {
    const requested = location.hash.replace("#", "") || "dashboard";
    const page = pages.includes(requested) ? requested : "dashboard";
    document.querySelectorAll("[data-view]").forEach(view => {
      view.classList.toggle("active", view.dataset.view === page);
    });
    document.querySelectorAll("[data-page]").forEach(link => {
      const active = link.dataset.page === page;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const heading = document.getElementById("pageHeading");
    if (heading) heading.textContent = page === "history" ? "Spending History" : page === "recurring" ? "Recurring Transactions" : page.charAt(0).toUpperCase() + page.slice(1);
    document.body.classList.remove("nav-open");
  }

  function renderSnapshot() {
    const data = window.FinMateStorage.read();
    const txns = data.transactions || [];
    const income = txns.filter(t => t.type === "income").reduce((sum, t) => sum + (Number(t.amountPaise) || 0), 0);
    const expenses = txns.filter(t => t.type === "expense").reduce((sum, t) => sum + (Number(t.amountPaise) || 0), 0);
    const cashback = txns.filter(t => t.cashbackStatus === "credited").reduce((sum, t) => sum + (Number(t.cashbackPaise) || 0), 0);
    const balance = (Number(data.settings.openingBalancePaise) || 0) + income + cashback - expenses;
    const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    const fmt = window.FinMateUtils.formatINR;
    setText("totalIncome", fmt(income));
    setText("totalExpenses", fmt(expenses));
    setText("remainingBalance", fmt(balance));
    setText("cashbackEarned", fmt(cashback));
    setText("transactionCount", String(txns.length));
    const days = Math.max(1, new Date().getDate());
    setText("dailyAverage", fmt(Math.round(expenses / days)));
    const categoryTotals = {};
    txns.filter(t => t.type === "expense").forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + (Number(t.amountPaise) || 0);
    });
    const top = Object.entries(categoryTotals).sort((a,b) => b[1] - a[1])[0];
    setText("topCategory", top ? top[0] : "—");
    window.FinMateHistory?.render();

    const categoryColors = {
      "Food": "#FF7043",
      "Snacks": "#FFC857",
      "Travel": "#42A5F5",
      "Stationery": "#AB8BFF",
      "College Stuff": "#26C6DA",
      "Clothes": "#EC6EAA",
      "Friends / Family": "#F48FB1",
      "Investment": "#26A69A",
      "Robotics Components": "#78909C",
      "Subscription": "#9575CD",
      "Miscellaneous": "#9E9E9E"
    };

    const chartLabels = Object.keys(categoryTotals);
    const chartValues = chartLabels.map(label => categoryTotals[label] / 100);
    const chartCanvas = document.getElementById("expenseChart");
    const chartEmpty = document.getElementById("expenseChartEmpty");
    if (chartCanvas && chartEmpty) {
      const hasExpenseData = chartLabels.length > 0 && typeof window.Chart !== "undefined";
      chartCanvas.hidden = !hasExpenseData;
      chartEmpty.hidden = hasExpenseData;
      if (hasExpenseData) {
        const css = getComputedStyle(document.documentElement);
        const textColor = css.getPropertyValue("--muted").trim() || "#95a398";
        if (expenseChart) expenseChart.destroy();
        expenseChart = new window.Chart(chartCanvas, {
          type: "doughnut",
          data: {
            labels: chartLabels,
            datasets: [{
              data: chartValues,
              backgroundColor: chartLabels.map(
                category => categoryColors[category] || "#B0BEC5"
              ),
              borderColor: css.getPropertyValue("--surface").trim() || "#181f1a",
              borderWidth: 3,
              hoverOffset: 7
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "66%",
            plugins: {
              legend: { position: "right", labels: { color: textColor, usePointStyle: true, pointStyle: "circle", padding: 14, boxWidth: 8, font: { family: "DM Sans", size: 11 } } },
              tooltip: { callbacks: { label: context => ` ${context.label}: ${fmt(Math.round(context.parsed * 100))}` } }
            }
          }
        });
      } else if (chartLabels.length > 0 && typeof window.Chart === "undefined") {
        chartEmpty.querySelector("strong").textContent = "Chart library unavailable";
        chartEmpty.querySelector("p").textContent = "Check your internet connection and reload to display the breakdown.";
      } else {
        chartEmpty.querySelector("strong").textContent = "No spending data yet";
        chartEmpty.querySelector("p").textContent = "Add an expense to see your category breakdown.";
      }
    }

    const recent = [...txns].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0, 5);
    const recentEl = document.getElementById("recentEmpty");
    if (recentEl) {
      if (!recent.length) {
        recentEl.className = "empty-state";
        recentEl.textContent = "No transactions yet. Your latest activity will appear here.";
      } else {
        recentEl.className = "recent-transaction-list";
        recentEl.innerHTML = recent.map(t => {
          const safe = window.FinMateUtils.escapeHTML;
          const date = new Date(`${t.date}T00:00:00`);
          const dateLabel = Number.isNaN(date.getTime()) ? safe(t.date) : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(date);
          const safeType = t.type === "income" ? "income" : "expense";
          const sign = safeType === "income" ? "+" : "−";
          return `<div class="recent-transaction-row"><div class="recent-transaction-main"><span class="recent-transaction-dot ${safeType}"></span><div><strong>${safe(t.description || "No description")}</strong><small>${safe(t.category)} · ${dateLabel}</small></div></div><strong class="${safeType === "income" ? "amount-income" : "amount-expense"}">${sign}${fmt(t.amountPaise)}</strong></div>`;
        }).join("");
      }
    }
  }
  
  function init() {
    const data = window.FinMateStorage.read();

    if (!localStorage.getItem(window.FinMateStorage.key)) {
      window.FinMateStorage.write(data);
    }

    applyTheme(data.settings.theme);
    navigate();

    // Initialize both modules.
    window.FinMateTransactions?.init();
    window.FinMateRecurring?.init();

    // Generate transactions that are due.
    window.FinMateRecurring?.processDueTransactions();

    // Refresh transaction list after generation.
    window.FinMateTransactions?.render();

    // Refresh dashboard and spending history.
    renderSnapshot();
    window.FinMateHistory?.init();

    const now = new Date();
    const dateLabel = document.getElementById("todayLabel");

    if (dateLabel) {
      dateLabel.textContent = new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }).format(now);
    }

    window.addEventListener("hashchange", () => {
      navigate();

      if (location.hash === "#history") {
        window.FinMateHistory?.render();
      }
    });

    document.getElementById("themeToggle")?.addEventListener("click", () => {
      applyTheme(
        document.documentElement.dataset.theme === "dark" ? "light" : "dark"
      );
    });

    document.getElementById("themeSelect")?.addEventListener("change", event => {
      applyTheme(event.target.value);
    });

    document.getElementById("menuToggle")?.addEventListener("click", () => {
      document.body.classList.toggle("nav-open");
    });

    document.getElementById("mobileScrim")?.addEventListener("click", () => {
      document.body.classList.remove("nav-open");
    });
  }


  window.FinMateApp = Object.freeze({ init, renderSnapshot, applyTheme });
})();
