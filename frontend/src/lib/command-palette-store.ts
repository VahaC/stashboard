import { create } from 'zustand'

/** V10.7 — open/closed state for the global command palette (Ctrl/⌘-K),
 *  shared between the header trigger button and the always-mounted
 *  `<CommandPalette />`. Deliberately not persisted (unlike auth-store) —
 *  there's nothing here worth remembering across reloads. */
interface CommandPaletteState {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useCommandPaletteStore = create<CommandPaletteState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
