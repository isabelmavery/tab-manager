import { describe, it, expect, beforeEach } from 'vitest';
import {
  getState, setState,
  addTab, removeTab, pinTab, unpinTab, reorder,
  getDomain, normUrl, parseImportLines, filterNewTabs,
} from './store.js';

beforeEach(() => setState([], []));

// ── helpers ────────────────────────────────────────────────

describe('getDomain', () => {
  it('strips www', () => expect(getDomain('https://www.github.com')).toBe('github.com'));
  it('handles bare domain', () => expect(getDomain('https://notion.so/page')).toBe('notion.so'));
});

describe('normUrl', () => {
  it('leaves https urls alone', () => expect(normUrl('https://example.com')).toBe('https://example.com'));
  it('prepends https to bare urls', () => expect(normUrl('example.com')).toBe('https://example.com'));
});

// ── addTab ─────────────────────────────────────────────────

describe('addTab', () => {
  it('adds to regular', () => {
    addTab('https://example.com', 'Example');
    expect(getState().regular).toHaveLength(1);
    expect(getState().pinned).toHaveLength(0);
  });

  it('saves the name', () => {
    addTab('https://example.com', 'My Site');
    expect(getState().regular[0].name).toBe('My Site');
  });

  it('uses domain as name when omitted', () => {
    addTab('https://www.notion.so');
    expect(getState().regular[0].name).toBe('notion.so');
  });

  it('normalizes url', () => {
    addTab('example.com', 'Example');
    expect(getState().regular[0].url).toBe('https://example.com');
  });
});

// ── pinTab ─────────────────────────────────────────────────

describe('pinTab', () => {
  it('moves tab from regular to pinned', () => {
    addTab('https://example.com', 'Example');
    const { id } = getState().regular[0];
    pinTab(id);
    expect(getState().pinned).toHaveLength(1);
    expect(getState().regular).toHaveLength(0);
    expect(getState().pinned[0].name).toBe('Example');
  });

  it('preserves tab data when pinning', () => {
    addTab('https://example.com', 'Example');
    const tab = getState().regular[0];
    pinTab(tab.id);
    expect(getState().pinned[0]).toEqual(tab);
  });

  it('does nothing if id not found in regular', () => {
    pinTab('nonexistent');
    expect(getState().pinned).toHaveLength(0);
  });

  it('does not affect other regular tabs', () => {
    addTab('https://a.com', 'A');
    addTab('https://b.com', 'B');
    const idA = getState().regular[0].id;
    pinTab(idA);
    expect(getState().regular).toHaveLength(1);
    expect(getState().regular[0].name).toBe('B');
  });
});

// ── unpinTab ───────────────────────────────────────────────

describe('unpinTab', () => {
  it('moves tab from pinned back to regular', () => {
    addTab('https://example.com', 'Example');
    const { id } = getState().regular[0];
    pinTab(id);
    unpinTab(id);
    expect(getState().pinned).toHaveLength(0);
    expect(getState().regular).toHaveLength(1);
  });

  it('does nothing if id not in pinned', () => {
    addTab('https://example.com', 'Example');
    const { id } = getState().regular[0];
    unpinTab(id); // not pinned yet
    expect(getState().regular).toHaveLength(1);
  });
});

// ── removeTab ──────────────────────────────────────────────

describe('removeTab', () => {
  it('removes from regular', () => {
    addTab('https://example.com', 'Example');
    const { id } = getState().regular[0];
    removeTab(id);
    expect(getState().regular).toHaveLength(0);
  });

  it('removes from pinned', () => {
    addTab('https://example.com', 'Example');
    const { id } = getState().regular[0];
    pinTab(id);
    removeTab(id);
    expect(getState().pinned).toHaveLength(0);
  });

  it('does not affect other tabs', () => {
    addTab('https://a.com', 'A');
    addTab('https://b.com', 'B');
    const idA = getState().regular[0].id;
    removeTab(idA);
    expect(getState().regular).toHaveLength(1);
    expect(getState().regular[0].name).toBe('B');
  });
});

// ── parseImportLines ───────────────────────────────────────

describe('parseImportLines', () => {
  it('parses a plain URL', () => {
    expect(parseImportLines('https://example.com')).toEqual([
      { url: 'https://example.com', name: '' },
    ]);
  });

  it('parses a name | url line', () => {
    expect(parseImportLines('My Site | https://example.com')).toEqual([
      { url: 'https://example.com', name: 'My Site' },
    ]);
  });

  it('parses multiple lines', () => {
    const result = parseImportLines('https://a.com\nhttps://b.com');
    expect(result).toHaveLength(2);
    expect(result[0].url).toBe('https://a.com');
    expect(result[1].url).toBe('https://b.com');
  });

  it('skips blank lines', () => {
    expect(parseImportLines('\nhttps://example.com\n\n')).toHaveLength(1);
  });

  it('skips lines with a pipe but no url', () => {
    expect(parseImportLines('My Site |')).toHaveLength(0);
  });

  it('trims whitespace from name and url', () => {
    const result = parseImportLines('  My Site  |  https://example.com  ');
    expect(result[0]).toEqual({ url: 'https://example.com', name: 'My Site' });
  });

  it('returns empty array for empty string', () => {
    expect(parseImportLines('')).toEqual([]);
  });

  it('handles mixed plain urls and name | url lines', () => {
    const result = parseImportLines('https://a.com\nSite B | https://b.com');
    expect(result[0]).toEqual({ url: 'https://a.com', name: '' });
    expect(result[1]).toEqual({ url: 'https://b.com', name: 'Site B' });
  });
});

// ── filterNewTabs ──────────────────────────────────────────

describe('filterNewTabs', () => {
  const state = {
    pinned:  [{ id: '1', url: 'https://github.com', name: 'GitHub' }],
    regular: [{ id: '2', url: 'https://notion.so',  name: 'Notion' }],
  };

  it('keeps tabs not already in state', () => {
    const result = filterNewTabs([{ url: 'https://example.com', name: '' }], state);
    expect(result).toHaveLength(1);
  });

  it('filters out urls already in regular', () => {
    const result = filterNewTabs([{ url: 'https://notion.so', name: '' }], state);
    expect(result).toHaveLength(0);
  });

  it('filters out urls already in pinned', () => {
    const result = filterNewTabs([{ url: 'https://github.com', name: '' }], state);
    expect(result).toHaveLength(0);
  });

  it('normalizes urls before comparing', () => {
    const result = filterNewTabs([{ url: 'notion.so', name: '' }], state);
    expect(result).toHaveLength(0);
  });

  it('returns all tabs when state is empty', () => {
    const result = filterNewTabs([{ url: 'https://example.com', name: '' }], { pinned: [], regular: [] });
    expect(result).toHaveLength(1);
  });
});

// ── reorder ────────────────────────────────────────────────

describe('reorder', () => {
  it('reorders within regular', () => {
    addTab('https://a.com', 'A');
    addTab('https://b.com', 'B');
    addTab('https://c.com', 'C');
    const [a, , c] = getState().regular;
    reorder('regular', a.id, c.id);
    expect(getState().regular.map(t => t.name)).toEqual(['B', 'C', 'A']);
  });

  it('reorders within pinned', () => {
    addTab('https://a.com', 'A');
    addTab('https://b.com', 'B');
    const [a, b] = getState().regular;
    pinTab(a.id); pinTab(b.id);
    const [pa, pb] = getState().pinned;
    reorder('pinned', pa.id, pb.id);
    expect(getState().pinned.map(t => t.name)).toEqual(['B', 'A']);
  });

  it('does nothing if ids are the same', () => {
    addTab('https://a.com', 'A');
    const { id } = getState().regular[0];
    reorder('regular', id, id);
    expect(getState().regular).toHaveLength(1);
  });
});
