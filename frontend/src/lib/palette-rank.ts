/** V10.7 — pure scoring/ranking for the command palette (Ctrl/⌘-K), kept free
 *  of React and cmdk so it's unit-testable on its own. The palette renders its
 *  groups in a fixed order (Services → Docker containers → Compose projects
 *  → Proxmox guests → Navigation) and asks this module only to rank + trim
 *  the items *within* one group — `Command shouldFilter={false}` on the cmdk
 *  side means cmdk does no filtering/sorting of its own. */

export type PaletteItemType = 'service' | 'container' | 'compose' | 'guest' | 'nav'

export interface PaletteItem {
  id: string
  type: PaletteItemType
  label: string
  sublabel?: string
  /** Secondary matchable field (service URL, container image, guest VMID). */
  secondary?: string
  onSelect: () => void
}

function scoreItem(item: PaletteItem, query: string): number {
  const label = item.label.toLowerCase()
  if (label.startsWith(query)) return 3
  if (label.includes(query)) return 2
  if (item.secondary && item.secondary.toLowerCase().includes(query)) return 1
  return 0
}

/** Ranks `items` against `query`, dropping non-matches, ordering
 *  prefix-match > substring-match > secondary-field-match, and breaking ties
 *  alphabetically. An empty/blank query matches nothing (the palette shows
 *  its empty-query state — the full nav list — separately). */
export function rankItems(items: PaletteItem[], query: string, limit: number = Infinity): PaletteItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return items
    .map((item) => ({ item, score: scoreItem(item, q) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.item.label.localeCompare(b.item.label)))
    .slice(0, limit)
    .map((s) => s.item)
}
