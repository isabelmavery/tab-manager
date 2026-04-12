const TAB_MANAGER_URL = 'http://localhost:3000';

// ── Tab data ────────────────────────────────────────────────

async function getOpenTabs() {
  return chrome.tabs.query({});
}

function formatTabsAsLines(tabs) {
  return tabs
    .filter(tab => tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'))
    .map(tab => `${tab.title || ''} | ${tab.url}`)
    .join('\n');
}

// ── Tab manager tab ─────────────────────────────────────────

async function findTabManagerTab() {
  const tabs = await chrome.tabs.query({ url: `${TAB_MANAGER_URL}/*` });
  return tabs[0] ?? null;
}

async function openTabManager() {
  return chrome.tabs.create({ url: TAB_MANAGER_URL });
}

// ── Injection ───────────────────────────────────────────────

// Runs inside the tab manager page — populates the import textarea and opens the panel.
function populateImportPanel(lines) {
  const panel  = document.getElementById('importPanel');
  const input  = document.getElementById('importInput');
  const toggle = document.getElementById('importToggle');

  if (!input) return { error: 'Import textarea not found — is this the Tab Manager?' };

  input.value = lines;
  input.dispatchEvent(new Event('input'));

  if (!panel.classList.contains('open')) {
    panel.classList.add('open');
    toggle.textContent = 'Cancel';
  }

  input.focus();
  return { ok: true };
}

async function injectTabs(tabId, lines) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: populateImportPanel,
    args: [lines],
  });
  return results[0]?.result ?? { error: 'No result from injection' };
}

// ── UI ──────────────────────────────────────────────────────

function setStatus(message, isError = false) {
  const el = document.getElementById('status');
  el.textContent = message;
  el.className = isError ? 'error' : '';
}

// ── Main ────────────────────────────────────────────────────

async function init() {
  const tabs  = await getOpenTabs();
  const lines = formatTabsAsLines(tabs);
  const count = lines ? lines.split('\n').length : 0;

  document.getElementById('count').textContent = `${count} tab${count === 1 ? '' : 's'} open`;
  document.getElementById('sendBtn').disabled = count === 0;

  document.getElementById('sendBtn').addEventListener('click', async () => {
    setStatus('');
    let target = await findTabManagerTab();

    if (!target) {
      await openTabManager();
      setStatus('Tab Manager opened — click again to import.');
      return;
    }

    await chrome.tabs.update(target.id, { active: true });
    const result = await injectTabs(target.id, lines);

    if (result.error) {
      setStatus(result.error, true);
    } else {
      setStatus('Tabs sent!');
      setTimeout(() => window.close(), 800);
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
