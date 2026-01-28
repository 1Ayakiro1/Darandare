import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type FabShape = 'adaptive' | 'circle' | 'rounded-square' | 'square'
export type FabAnimation = 'scale' | 'bounce' | 'rotate' | 'none'

interface BottomBarState {
  enabled: boolean
  fabShape: FabShape
  fabAnimation: FabAnimation
  showLabels: boolean
  hapticFeedback: boolean
  setEnabled: (enabled: boolean) => void
  setFabShape: (shape: FabShape) => void
  setFabAnimation: (animation: FabAnimation) => void
  setShowLabels: (show: boolean) => void
  setHapticFeedback: (enabled: boolean) => void
}

export const useBottomBarStore = create<BottomBarState>()(
  persist(
    (set) => ({
      enabled: true,
      fabShape: 'adaptive',
      fabAnimation: 'scale',
      showLabels: false,
      hapticFeedback: true,
      setEnabled: (enabled) => set({ enabled }),
      setFabShape: (shape) => set({ fabShape: shape }),
      setFabAnimation: (animation) => set({ fabAnimation: animation }),
      setShowLabels: (show) => set({ showLabels: show }),
      setHapticFeedback: (enabled) => set({ hapticFeedback: enabled }),
    }),
    {
      name: 'bottom-bar-settings',
    }
  )
)
