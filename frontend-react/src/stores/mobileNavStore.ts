import { create } from 'zustand'

interface MobileNavState {
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void
}

export const useMobileNavStore = create<MobileNavState>()((set) => ({
  mobileNavOpen: false,
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
}))
