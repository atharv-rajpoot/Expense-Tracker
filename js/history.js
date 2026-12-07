
/* FinMate: Spending History */
(() => {
  "use strict";

  const MONTHS = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
  ];

  let monthlyChart = null;

  const byId = id => document.getElementById(id);

  const formatINR = paise =>
    window.FinMateUtils.formatINR(paise || 0);

  function getTransactions() {
    return (window.FinMateStorage.read().transactions || [])
      .filter(t =>
        t.type === "expense" &&
        /^\d{4}-\d{2}-\d{2}$/.test(t.date)
      );
  }

  function buildYearData(year) {
    const monthly = MONTHS.map((month, index) => ({
      month,
      index,
      totalPaise: 0,
      count: 0,
      categories: {}
    }));

    getTransactions().forEach(transaction => {
      const [yearPart, monthPart] =
        transaction.date.split("-").map(Number);

      if (yearPart !== year || monthPart < 1 || monthPart > 12) {
        return;
      }

      const row = monthly[monthPart - 1];
      const amount = Math.max(
        0,
        Number(transaction.amountPaise) || 0
      );

      row.totalPaise += amount;
      row.count += 1;

      const category = transaction.category || "Miscellaneous";

      row.categories[category] =
        (row.categories[category] || 0) + amount;
    });

    return monthly;
  }

  function render() {
    const select = byId("historyYear");
    if (!select) return;

    const transactions = getTransactions();
    const currentYear = new Date().getFullYear();

    const years = [
      ...new Set([
        currentYear,
        ...transactions.map(t => Number(t.date.slice(0, 4)))
      ])
    ].filter(Number.isFinite).sort((a, b) => b - a);

    const previous = Number(select.value) || currentYear;

    select.innerHTML = years
      .map(year => `<option value="${year}">${year}</option>`)
      .join("");

    select.value = String(
      years.includes(previous) ? previous : years[0]
    );

    const selectedYear = Number(select.value);
    const months = buildYearData(selectedYear);

    const total = months.reduce(
      (sum, month) => sum + month.totalPaise, 0
    );

    const activeMonths = months.filter(
      month => month.totalPaise > 0
    );

    const highest = activeMonths.length
      ? [...activeMonths].sort(
          (a, b) => b.totalPaise - a.totalPaise
        )[0]
      : null;

    const lowest = activeMonths.length
      ? [...activeMonths].sort(
          (a, b) => a.totalPaise - b.totalPaise
        )[0]
      : null;

    const setText = (id, value) => {
      const el = byId(id);
      if (el) el.textContent = value;
    };

    setText("historyYearTotal", formatINR(total));
    setText("historyHighestMonth", highest ? highest.month : "—");
    setText(
      "historyHighestAmount",
      highest ? formatINR(highest.totalPaise) : "No expenses"
    );
    setText("historyLowestMonth", lowest ? lowest.month : "—");
    setText(
      "historyLowestAmount",
      lowest ? formatINR(lowest.totalPaise) : "No expenses"
    );

    setText(
      "historyTransactionCount",
      String(months.reduce((sum, month) => sum + month.count, 0))
    );

    const tbody = byId("historyMonthlyBody");

    tbody.innerHTML = months.map(month => {
      const topCategory = Object.entries(month.categories)
        .sort((a, b) => b[1] - a[1])[0];

      return `
        <tr>
          <td><strong>${month.month}</strong></td>
          <td>${month.count}</td>
          <td>${topCategory
            ? window.FinMateUtils.escapeHTML(topCategory[0])
            : "—"}</td>
          <td class="history-amount">
            ${formatINR(month.totalPaise)}
          </td>
        </tr>
      `;
    }).join("");

    const canvas = byId("monthlySpendingChart");
    const empty = byId("historyChartEmpty");

    if (!canvas || !empty) return;

    const hasData =
      total > 0 && typeof window.Chart !== "undefined";

    canvas.hidden = !hasData;
    empty.hidden = hasData;

    if (monthlyChart) {
      monthlyChart.destroy();
      monthlyChart = null;
    }

    if (hasData) {
      const css = getComputedStyle(document.documentElement);
      const accent =
        css.getPropertyValue("--accent-strong").trim() || "#67c984";
      const muted =
        css.getPropertyValue("--muted").trim() || "#95a398";

      monthlyChart = new window.Chart(canvas, {
        type: "bar",

        data: {
          labels: months.map(month => month.month.slice(0, 3)),

          datasets: [{
            label: "Expenses",
            data: months.map(month => month.totalPaise / 100),
            backgroundColor: months.map(
              month => month.totalPaise > 0
                ? accent
                : `${accent}35`
            ),
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 34
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: { display: false },

            tooltip: {
              callbacks: {
                label: context =>
                  ` ${formatINR(Math.round(context.parsed.y * 100))}`
              }
            }
          },

          scales: {
            x: {
              grid: { display: false },
              ticks: {
                color: muted,
                font: { family: "DM Sans", size: 10 }
              }
            },

            y: {
              beginAtZero: true,
              grid: {
                color:
                  css.getPropertyValue("--border").trim() || "#29352d"
              },
              ticks: {
                color: muted,
                callback: value =>
                  `₹${Number(value).toLocaleString("en-IN")}`,
                font: { family: "DM Sans", size: 10 }
              }
            }
          }
        }
      });
    } else {
      empty.querySelector("strong").textContent =
        total > 0
          ? "Chart library unavailable"
          : "No expenses for this year";

      empty.querySelector("p").textContent =
        total > 0
          ? "Check your internet connection and reload to display the monthly chart."
          : "Add expense transactions dated in this year to build your spending history.";
    }
  }

  function init() {
    byId("historyYear")?.addEventListener("change", render);
    render();
  }

  window.FinMateHistory = Object.freeze({ init, render });
})();
