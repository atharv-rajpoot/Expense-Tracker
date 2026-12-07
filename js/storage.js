/* FinMate storage layer. All money values are stored as integer paise. */
(() => {
  "use strict";
  const STORAGE_KEY = "finmate_data";
  const SCHEMA_VERSION = 1;

  const defaultData = () => ({
    schemaVersion: SCHEMA_VERSION,
    settings: {
      theme: "dark",
      currency: "INR",
      dateFormat: "DD/MM/YYYY",
      openingBalancePaise: 0
    },
    transactions: [],
    budgets: [],
    recurringRules: []
  });

  function read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
        console.warn("FinMate: unsupported or invalid data schema. Using fresh defaults.");
        return defaultData();
      }
      return { ...defaultData(), ...parsed };
    } catch (error) {
      console.error("FinMate: could not read local data.", error);
      return defaultData();
    }
  }

  function write(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error("FinMate: could not save local data.", error);
      return false;
    }
  }

  function update(mutator) {
    const data = read();
    const next = mutator(data) || data;
    return write(next) ? next : null;
  }

  function reset() {
    const fresh = defaultData();
    return write(fresh) ? fresh : null;
  }

  window.FinMateStorage = Object.freeze({
    key: STORAGE_KEY,
    schemaVersion: SCHEMA_VERSION,
    read,
    write,
    update,
    reset,
    defaults: defaultData
  });
})();
