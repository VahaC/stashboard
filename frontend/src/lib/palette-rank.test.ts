import { describe, it, expect, vi } from 'vitest'
import { rankItems, type PaletteItem } from './palette-rank'

function makeItem(overrides: Partial<PaletteItem> = {}): PaletteItem {
  return {
    id: overrides.id ?? 'id',
    type: overrides.type ?? 'service',
    label: overrides.label ?? 'Item',
    sublabel: overrides.sublabel,
    secondary: overrides.secondary,
    onSelect: overrides.onSelect ?? vi.fn(),
  }
}

describe('rankItems', () => {
  it('returns nothing for an empty or blank query', () => {
    const items = [makeItem({ label: 'Jellyfin' })]
    expect(rankItems(items, '')).toEqual([])
    expect(rankItems(items, '   ')).toEqual([])
  })

  it('ranks a prefix match above a substring match', () => {
    const jellyfin = makeItem({ id: 'a', label: 'Jellyfin' })
    const notJellyfin = makeItem({ id: 'b', label: 'My Jellyfin Mirror' })
    const result = rankItems([notJellyfin, jellyfin], 'jelly')
    expect(result.map((i) => i.id)).toEqual(['a', 'b'])
  })

  it('ranks a secondary-field match below a label match', () => {
    const byImage = makeItem({ id: 'img', label: 'web-1', secondary: 'nginx:1.27' })
    const byLabel = makeItem({ id: 'lbl', label: 'nginx-proxy' })
    const result = rankItems([byImage, byLabel], 'nginx')
    expect(result.map((i) => i.id)).toEqual(['lbl', 'img'])
  })

  it('excludes items that match neither the label nor the secondary field', () => {
    const match = makeItem({ id: 'match', label: 'Jellyfin' })
    const noMatch = makeItem({ id: 'no-match', label: 'Immich', secondary: 'ghcr.io/immich' })
    expect(rankItems([match, noMatch], 'jelly').map((i) => i.id)).toEqual(['match'])
  })

  it('breaks ties alphabetically within the same score tier', () => {
    const b = makeItem({ id: 'b', label: 'proxy-b' })
    const a = makeItem({ id: 'a', label: 'proxy-a' })
    const result = rankItems([b, a], 'proxy')
    expect(result.map((i) => i.id)).toEqual(['a', 'b'])
  })

  it('caps results at the given limit, keeping the best-ranked ones', () => {
    const items = Array.from({ length: 8 }, (_, i) => makeItem({ id: `c${i}`, label: `container-${i}` }))
    const result = rankItems(items, 'container', 5)
    expect(result).toHaveLength(5)
    expect(result.map((i) => i.id)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4'])
  })

  it('does not cap results when no limit is given (e.g. navigation actions)', () => {
    const items = Array.from({ length: 8 }, (_, i) => makeItem({ id: `n${i}`, label: `Settings: option ${i}` }))
    expect(rankItems(items, 'settings')).toHaveLength(8)
  })

  it('matching is case-insensitive', () => {
    const item = makeItem({ label: 'Jellyfin' })
    expect(rankItems([item], 'JELLY')).toHaveLength(1)
  })
})
