import { setMemoryPref, useMemoryPref, type MemoryPref } from "@/lib/memoir/memory-prefs";

function Row({ k, label, hint }: { k: MemoryPref; label: string; hint: string }) {
  const on = useMemoryPref(k);
  return (
    <label className="memory-pref-row">
      <span>
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => setMemoryPref(k, e.target.checked)} aria-label={label} />
    </label>
  );
}

/** Settings toggles for memory pop-ups. Both start off. */
export function MemorySettings() {
  return (
    <div className="memory-prefs" id="memory-popups">
      <p className="memory-prefs-title">memory pop-ups</p>
      <Row k="onThisDay" label="on this day" hint="a gentle card with what you kept on this date in years past. off unless you turn it on." />
      <Row k="monthlyRecap" label="monthly recap" hint="a little card at the start of each month looking back at the last one. off unless you turn it on." />
    </div>
  );
}
