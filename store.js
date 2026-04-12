// Pure state management — no DOM, no localStorage.
// index.html imports this and handles persistence separately.

let pinned  = [];
let regular = [];

export function getState() {
  return { pinned, regular };
}

// Used by tests and by localStorage load
export function setState(p = [], r = []) {
  pinned  = p;
  regular = r;
}

export function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function getDomain(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); }
  catch { return url; }
}

export function normUrl(url) {
  url = url.trim();
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function addTab(url, name) {
  url = normUrl(url);
  regular = [...regular, { id: uid(), url, name: name || getDomain(url) }];
}

export function removeTab(id) {
  pinned  = pinned.filter(t => t.id !== id);
  regular = regular.filter(t => t.id !== id);
}

export function pinTab(id) {
  const tab = regular.find(t => t.id === id);
  if (!tab) return;
  regular = regular.filter(t => t.id !== id);
  pinned  = [...pinned, tab];
}

export function unpinTab(id) {
  const tab = pinned.find(t => t.id === id);
  if (!tab) return;
  pinned  = pinned.filter(t => t.id !== id);
  regular = [tab, ...regular];
}

export function filterNewTabs(tabs, { pinned, regular }) {
  const existing = new Set([...pinned, ...regular].map(t => t.url));
  return tabs.filter(t => !existing.has(normUrl(t.url)));
}

export function parseImportLines(text) {
  return text
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return null;
      const pipeIdx = trimmed.indexOf("|");
      if (pipeIdx !== -1) {
        const name = trimmed.slice(0, pipeIdx).trim();
        const url  = trimmed.slice(pipeIdx + 1).trim();
        return url ? { url, name } : null;
      }
      return { url: trimmed, name: "" };
    })
    .filter(Boolean);
}

export function reorder(section, fromId, toId) {
  const arr = [...(section === 'pinned' ? pinned : regular)];
  const si  = arr.findIndex(t => t.id === fromId);
  const di  = arr.findIndex(t => t.id === toId);
  if (si === -1 || di === -1 || si === di) return;
  const [moved] = arr.splice(si, 1);
  arr.splice(di, 0, moved);
  if (section === 'pinned') pinned = arr;
  else regular = arr;
}
