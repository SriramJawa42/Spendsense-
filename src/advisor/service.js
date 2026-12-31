const BLOCKS = "finexpenser:advisor-blocks";
const LOCK = "finexpenser:advisor-lock";
// Five blocked requests within ten minutes pauses the advisor for five minutes (stops people probing the rules).
export function registerBlock() {
  const now = Date.now();
  let list = [];
  try { list = JSON.parse(sessionStorage.getItem(BLOCKS) || "[]").filter((t) => now - t < 600000); } catch { list = []; }
  list.push(now);
  try { sessionStorage.setItem(BLOCKS, JSON.stringify(list)); } catch { /* ignore */ }
  if (list.length >= 5) { try { localStorage.setItem(LOCK, String(now + 300000)); sessionStorage.removeItem(BLOCKS); } catch { /* ignore */ } }
}
export function lockedFor() {
  try { return Math.max(0, Number(localStorage.getItem(LOCK) || 0) - Date.now()); } catch { return 0; }
}

