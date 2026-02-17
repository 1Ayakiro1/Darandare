/**
 * Command palette (search) global state.
 * Opens via Cmd/Ctrl+K or header search button.
 */
import { create } from 'zustand'

type CommandPaletteState = {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useCommandPaletteStore = create<CommandPaletteState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
