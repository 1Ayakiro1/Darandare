import { create } from 'zustand'

/**
 * Global state for hub hover cards: only one hub popover can be open at a time.
 * Prevents overlapping when multiple hub links are close together.
 */
interface HubPopoverState {
  openHubId: string | null
  setOpenHubId: (id: string | null) => void
}

export const useHubPopoverStore = create<HubPopoverState>((set) => ({
  openHubId: null,
  setOpenHubId: (id) => set({ openHubId: id }),
}))
