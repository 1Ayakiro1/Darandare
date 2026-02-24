import { create } from 'zustand'

interface AccountSheetState {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useAccountSheetStore = create<AccountSheetState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
