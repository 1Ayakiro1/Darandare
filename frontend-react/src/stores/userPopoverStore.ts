import { create } from 'zustand'

/**
 * Global state for user hover cards: only one user popover can be open at a time.
 * We store both the open user id and the trigger instance id so that only the
 * specific trigger that received the hover shows content (same user can appear
 * in many cards/comments — only the hovered instance must show the card).
 */
interface UserPopoverState {
  openUserId: string | null
  openTriggerId: string | null
  setOpen: (userId: string, triggerId: string) => void
  setClose: () => void
}

export const useUserPopoverStore = create<UserPopoverState>((set) => ({
  openUserId: null,
  openTriggerId: null,
  setOpen: (userId, triggerId) => set({ openUserId: userId, openTriggerId: triggerId }),
  setClose: () => set({ openUserId: null, openTriggerId: null }),
}))
