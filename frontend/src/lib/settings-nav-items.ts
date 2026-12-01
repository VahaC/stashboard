import { Bell, TerminalSquare, SquareChevronRight, Server, RefreshCw, HardDrive, Activity, Database, UserCog, Trash2, Plus, Copy, ArchiveRestore, HomeIcon, Globe, ShieldCheck } from 'lucide-react'

// V10.7 — moved out of pages/Settings.tsx (a lazy route) so the command
// palette can reuse the same list without pulling that route's whole chunk
// into the eager bundle.
export const settingsNavItems = [
  { to: '/settings/account', label: 'Account', group: 'General', icon: UserCog },
  { to: '/settings/sso', label: 'Single sign-on', group: 'General', icon: ShieldCheck },
  { to: '/settings/backup', label: 'Backup / Restore', group: 'General', icon: Database },
  { to: '/settings/notifications', label: 'Notifications', group: 'General', icon: Bell },
  { to: '/settings/container-exec', label: 'Container exec', group: 'Docker', icon: SquareChevronRight },
  { to: '/settings/host-terminal', label: 'Host terminal', group: 'Docker', icon: TerminalSquare },
  { to: '/settings/image-cleanup', label: 'Image cleanup', group: 'Docker', icon: HardDrive },
  { to: '/settings/proxmox-console', label: 'Guest console', group: 'Proxmox', icon: Server },
  { to: '/settings/proxmox-updates', label: 'Proxmox updates', group: 'Proxmox', icon: RefreshCw },
  { to: '/settings/proxmox-create', label: 'Create guest', group: 'Proxmox', icon: Plus },
  { to: '/settings/proxmox-clone', label: 'Clone/snapshot', group: 'Proxmox', icon: Copy },
  { to: '/settings/proxmox-restore', label: 'Restore guest', group: 'Proxmox', icon: ArchiveRestore },
  { to: '/settings/proxmox-destroy', label: 'Destroy guest', group: 'Proxmox', icon: Trash2 },
  { to: '/settings/health-checks', label: 'Health checks', group: 'Services', icon: Activity },
  { to: '/settings/status-pages', label: 'Status pages', group: 'Services', icon: Globe },
  { to: '/settings/home-assistant', label: 'Home Assistant', group: 'Integrations', icon: HomeIcon },
]
