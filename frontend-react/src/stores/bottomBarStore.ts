import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface BottomBarState {
  showLabels: boolean
  setShowLabels: (show: boolean) => void
}

export const useBottomBarStore = create<BottomBarState>()(
  persist(
    (set) => ({
      showLabels: false,
      setShowLabels: (show) => set({ showLabels: show }),
    }),
    { name: 'bottom-bar-settings' }
  )
)
