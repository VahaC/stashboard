import { LayoutGrid, FolderTree, Container, ScrollText, Server } from 'lucide-react'

// V10.7 — extracted from AppLayout so the command palette can reuse the same
// list of main nav targets as the sidebar, one source of truth for both.
export const mainNavItems = [
  { to: '/', label: 'Services', icon: LayoutGrid, end: true },
  { to: '/docker', label: 'Docker', icon: Container, end: false },
  { to: '/proxmox', label: 'Proxmox', icon: Server, end: false },
  { to: '/categories', label: 'Categories', icon: FolderTree, end: false },
  { to: '/audit', label: 'Audit', icon: ScrollText, end: false },
]
