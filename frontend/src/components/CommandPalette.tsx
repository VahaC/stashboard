import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Command } from 'cmdk'
import { Search, LayoutGrid, Container, FileCode, Server, Compass } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { useCommandPaletteStore } from '@/lib/command-palette-store'
import { useServices, useDockerConnections, useDockerAllInstanceContainers } from '@/lib/queries'
import { useProxmoxConnections } from '@/lib/proxmox-queries'
import { isProxmoxNode, isProxmoxQemu } from '@/lib/proxmox-page'
import { mainNavItems } from '@/lib/nav-items'
import { settingsNavItems } from '@/lib/settings-nav-items'
import { helpNavItems } from '@/lib/help-nav-items'
import { rankItems, type PaletteItem, type PaletteItemType } from '@/lib/palette-rank'
import '@/styles/command-palette.css'

interface PaletteGroup {
  key: string
  heading: string
  items: PaletteItem[]
}

/** Entity groups are capped; "Navigation" isn't (it's a small fixed list —
 *  see the design notes in palette-rank.ts). */
const GROUP_LIMIT = 5

const PALETTE_ICONS: Record<PaletteItemType, typeof Search> = {
  service: LayoutGrid,
  container: Container,
  compose: FileCode,
  guest: Server,
  nav: Compass,
}

/**
 * V10.7 — global command palette (`Ctrl`/`⌘`+`K`). Always mounted (in
 * `AppLayout`) so the shortcut works from any page. Fixed group order:
 * Services → Docker containers → Compose projects → Proxmox guests →
 * Navigation. `Command shouldFilter={false}` because ranking/limiting is
 * done ourselves in `palette-rank.ts` (keeps the group order fixed, which
 * cmdk's own sort doesn't guarantee) — cmdk here only supplies keyboard
 * navigation, selection and rendering.
 */
export function CommandPalette() {
  const open = useCommandPaletteStore((s) => s.open)
  const setOpen = useCommandPaletteStore((s) => s.setOpen)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  // V10.7 design: prefetch Docker/Proxmox lists "on the fly" the first time
  // the palette opens, not eagerly at app boot — most pages never touch them.
  // Adjusted directly during render (React's documented pattern for a
  // one-way latch) rather than in an effect, since it only ever flips once.
  const [everOpened, setEverOpened] = useState(false)
  if (open && !everOpened) setEverOpened(true)

  /* eslint-disable react-hooks/set-state-in-effect -- clearing the search box
     is a reaction to the dialog closing (Escape / overlay click / a
     selection), not state derived from the current render */
  useEffect(() => {
    if (!open) setQuery('')
  }, [open])
  /* eslint-enable react-hooks/set-state-in-effect */

  // ── Global shortcut, ignored while another dialog is already open ──────
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const isShortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'
      if (!isShortcut) return
      e.preventDefault()
      if (open) return
      if (document.querySelector('[role="dialog"]')) return
      setOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, setOpen])

  const services = useServices()
  const dockerConnections = useDockerConnections(everOpened)
  const proxmoxConnections = useProxmoxConnections(everOpened)
  const conns = useMemo(() => dockerConnections.data ?? [], [dockerConnections.data])
  const containerQueries = useDockerAllInstanceContainers(conns, everOpened)

  const go = (to: string) => {
    setOpen(false)
    navigate(to)
  }

  const serviceItems = useMemo<PaletteItem[]>(() => (services.data ?? []).map((s) => ({
    id: `service:${s.id}`,
    type: 'service',
    label: s.name,
    sublabel: s.mainUrl,
    secondary: s.mainUrl,
    onSelect: () => go(`/?service=${s.id}`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [services.data])

  const containerItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = []
    conns.forEach((conn, i) => {
      const cards = containerQueries[i]?.data ?? []
      for (const card of cards) {
        items.push({
          id: `container:${conn.id}:${card.name}`,
          type: 'container',
          label: card.name,
          sublabel: `${conn.name} · ${card.image}`,
          secondary: card.image,
          onSelect: () => go(`/docker?connection=${conn.id}&container=${encodeURIComponent(card.name)}`),
        })
      }
    })
    return items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conns, containerQueries])

  const composeItems = useMemo<PaletteItem[]>(() => {
    const seen = new Set<string>()
    const items: PaletteItem[] = []
    conns.forEach((conn, i) => {
      const cards = containerQueries[i]?.data ?? []
      for (const card of cards) {
        const project = card.composeProject?.trim()
        if (!project) continue
        const key = `${conn.id}:${project}`
        if (seen.has(key)) continue
        seen.add(key)
        items.push({
          id: `compose:${key}`,
          type: 'compose',
          label: project,
          sublabel: conn.name,
          onSelect: () => go(`/docker?connection=${conn.id}&project=${encodeURIComponent(project)}`),
        })
      }
    })
    return items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conns, containerQueries])

  const guestItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = []
    for (const conn of proxmoxConnections.data ?? []) {
      for (const guest of conn.guests) {
        if (isProxmoxNode(guest.guestType)) continue
        items.push({
          id: `guest:${conn.id}:${guest.vmId}`,
          type: 'guest',
          label: guest.name,
          sublabel: `${conn.name} · ${isProxmoxQemu(guest.guestType) ? 'VM' : 'LXC'} · #${guest.vmId}`,
          secondary: String(guest.vmId),
          onSelect: () => go(`/proxmox?connection=${conn.id}&vmid=${guest.vmId}`),
        })
      }
    }
    return items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proxmoxConnections.data])

  const navItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = mainNavItems.map((item) => ({
      id: `nav:${item.to}`,
      type: 'nav',
      label: item.label,
      onSelect: () => go(item.to),
    }))
    // /tags has no sidebar link today but is a real route — surfaced here so
    // it's reachable at all.
    items.push({ id: 'nav:/tags', type: 'nav', label: 'Tags', onSelect: () => go('/tags') })
    for (const item of settingsNavItems) {
      items.push({
        id: `nav:${item.to}`, type: 'nav', label: `Settings: ${item.label}`, onSelect: () => go(item.to),
      })
    }
    for (const item of helpNavItems) {
      items.push({ id: `nav:${item.to}`, type: 'nav', label: `Help: ${item.label}`, onSelect: () => go(item.to) })
    }
    return items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const trimmedQuery = query.trim()
  const groups = useMemo<PaletteGroup[]>(() => {
    if (!trimmedQuery) {
      return [{ key: 'nav', heading: 'Navigation', items: navItems }]
    }
    return [
      { key: 'service', heading: 'Services', items: rankItems(serviceItems, trimmedQuery, GROUP_LIMIT) },
      { key: 'container', heading: 'Docker containers', items: rankItems(containerItems, trimmedQuery, GROUP_LIMIT) },
      { key: 'compose', heading: 'Compose projects', items: rankItems(composeItems, trimmedQuery, GROUP_LIMIT) },
      { key: 'guest', heading: 'Proxmox guests', items: rankItems(guestItems, trimmedQuery, GROUP_LIMIT) },
      { key: 'nav', heading: 'Navigation', items: rankItems(navItems, trimmedQuery) },
    ].filter((g) => g.items.length > 0)
  }, [trimmedQuery, serviceItems, containerItems, composeItems, guestItems, navItems])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="cmdk-modal-content"
        onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus() }}
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search services, Docker containers, Compose projects, Proxmox guests, and pages.
        </DialogDescription>
        <Command shouldFilter={false} loop label="Command palette" className="cmdk-root">
          <div className="cmdk-input-row">
            <Search className="cmdk-input-icon h-3.5 w-3.5" aria-hidden />
            <Command.Input
              ref={inputRef}
              value={query}
              onValueChange={setQuery}
              placeholder="Search services, containers, guests, pages…"
            />
          </div>
          <Command.List>
            <Command.Empty className="cmdk-empty">No results.</Command.Empty>
            {groups.map((g) => (
              <Command.Group key={g.key} heading={g.heading}>
                {g.items.map((item) => (
                  <Command.Item key={item.id} value={item.id} onSelect={() => item.onSelect()}>
                    <PaletteIcon type={item.type} />
                    <span className="cmdk-item-label">{item.label}</span>
                    {item.sublabel && <span className="cmdk-item-sublabel">{item.sublabel}</span>}
                  </Command.Item>
                ))}
              </Command.Group>
            ))}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function PaletteIcon({ type }: { type: PaletteItemType }) {
  const Icon = PALETTE_ICONS[type]
  return <Icon className="cmdk-item-icon h-3.5 w-3.5" aria-hidden />
}
