import { useEffect, useRef } from "react";
import { refreshGroup } from "./groupClient";
import { maySync, syncInterval } from "./syncPolicy";

// Refresh shared groups while visible. Use bounded backoff on failed requests.
// No background polling, overlapping polls, or personal data uploads.
export function useGroupSync(uid, data, update, page) {
  const ref = useRef(data); ref.current = data;
  const groupCount = data.groups.filter(g => g.cloud).length;
  useEffect(() => {
    let running = false, stopped = false, timer, failures = 0;
    const eligible = () => maySync({hidden:document.hidden,online:navigator.onLine,groups:groupCount});
    const schedule = () => {
      clearTimeout(timer);
      if (!stopped && eligible()) timer = setTimeout(refresh, syncInterval(page, failures));
    };
    async function refresh() {
      if (running || stopped || !eligible()) return;
      clearTimeout(timer);
      running = true;
      let errors = 0;
      try {
        const groups = ref.current.groups.filter(g => g.cloud);
        await Promise.allSettled(groups.map(async g => {
          try {
            await refreshGroup(uid, g, fn => { if (!stopped) update(fn); });
            if (!stopped) window.dispatchEvent(new CustomEvent("split:status", { detail: { id: g.id, error: "" } }));
          } catch (e) {
            errors++;
            if (!stopped) window.dispatchEvent(new CustomEvent("split:status", { detail: { id: g.id, error: e.message } }));
          }
        }));
      } finally { running = false; failures = errors ? failures + 1 : 0; schedule(); }
    }
    const wake = () => { clearTimeout(timer); if (eligible()) { failures = 0; refresh(); } };
    if (groupCount) refresh();
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    window.addEventListener("offline", wake);
    document.addEventListener("visibilitychange", wake);
    return () => { stopped = true; clearTimeout(timer); window.removeEventListener("focus", wake); window.removeEventListener("online", wake); window.removeEventListener("offline", wake); document.removeEventListener("visibilitychange", wake); };
  }, [uid, update, page, groupCount]);
}
