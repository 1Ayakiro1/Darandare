import { create } from 'zustand'

/**
 * Global state for user hover cards: only one user popover can be open at a time.
 * Prevents overlapping when multiple author links are close together.
 */
interface UserPopoverState {
  openUserId: string | null
  setOpenUserId: (id: string | null) => void
}

export const useUserPopoverStore = create<UserPopoverState>((set) => ({
  openUserId: null,
  setOpenUserId: (id) => set({ openUserId: id }),
}))
