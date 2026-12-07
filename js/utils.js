(() => {
  "use strict";
  const formatINR = (paise = 0) => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format((Number(paise) || 0) / 100);

  const toPaise = (rupees) => {
    const value = Number(rupees);
    if (!Number.isFinite(value)) throw new TypeError("Amount must be a valid number.");
    return Math.round(value * 100);
  };

  const localISODate = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  window.FinMateUtils = Object.freeze({ formatINR, toPaise, localISODate, escapeHTML });
})();
