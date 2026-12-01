import { Server, KeyRound, Container, ShieldCheck } from 'lucide-react'

// V10.7 — moved out of pages/Help.tsx (a lazy route) so the command palette
// can reuse the same list without pulling that route's whole chunk into the
// eager bundle.
export const helpNavItems = [
  { to: '/help/proxmox-api', label: 'Proxmox · API token', icon: KeyRound },
  { to: '/help/proxmox-ssh', label: 'Proxmox · SSH key', icon: Server },
  { to: '/help/docker-ssh', label: 'Docker · SSH tunnel', icon: Container },
  { to: '/help/docker-tls', label: 'Docker · TCP + TLS', icon: ShieldCheck },
]
