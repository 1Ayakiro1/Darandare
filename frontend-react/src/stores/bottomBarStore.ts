import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type FabShape = 'adaptive' | 'circle' | 'rounded-square' | 'square'
export type FabAnimation = 'scale' | 'bounce' | 'rotate' | 'none'
export type BarBlur = 'none' | 'light' | 'medium' | 'strong'
export type IconSize = 'small' | 'medium' | 'large'
export type ActiveIndicator = 'scale' | 'color' | 'underline' | 'background'
export type TabTransition = 'none' | 'fade' | 'slide' | 'scale' | 'rotate' | 'bounce'
export type TabId = 
  | 'home' 
  | 'explore' 
  | 'notifications' 
  | 'profile'
  | 'bookmarks'
  | 'messages'
  | 'communities'
  | 'events'
  | 'leaderboard'
  | 'achievements'
  | 'settings'
  | 'create'
export type FabPosition = 'center' | 'right' | 'hidden'

export interface TabConfig {
  id: TabId
  visible: boolean
  order: number
}

interface BottomBarState {
  enabled: boolean
  fabShape: FabShape
  fabAnimation: FabAnimation
  showLabels: boolean
  hapticFeedback: boolean
  barBlur: BarBlur
  iconSize: IconSize
  activeIndicator: ActiveIndicator
  hideInactive: boolean
  compactMode: boolean
  tabTransition: TabTransition
  tabs: TabConfig[]
  fabPosition: FabPosition
  fabSize: 'small' | 'medium' | 'large'
  setEnabled: (enabled: boolean) => void
  setFabShape: (shape: FabShape) => void
  setFabAnimation: (animation: FabAnimation) => void
  setShowLabels: (show: boolean) => void
  setHapticFeedback: (enabled: boolean) => void
  setBarBlur: (blur: BarBlur) => void
  setIconSize: (size: IconSize) => void
  setActiveIndicator: (indicator: ActiveIndicator) => void
  setHideInactive: (hide: boolean) => void
  setCompactMode: (compact: boolean) => void
  setTabTransition: (transition: TabTransition) => void
  setTabVisibility: (id: TabId, visible: boolean) => void
  reorderTabs: (tabs: TabConfig[]) => void
  addTab: (id: TabId) => void
  removeTab: (id: TabId) => void
  setFabPosition: (position: FabPosition) => void
  setFabSize: (size: 'small' | 'medium' | 'large') => void
}

export const useBottomBarStore = create<BottomBarState>()(
  persist(
    (set) => ({
      enabled: true,
      fabShape: 'adaptive',
      fabAnimation: 'scale',
      showLabels: false,
      hapticFeedback: true,
      barBlur: 'medium',
      iconSize: 'medium',
      activeIndicator: 'scale',
      hideInactive: false,
      compactMode: false,
      tabTransition: 'fade',
      tabs: [
        { id: 'home', visible: true, order: 0 },
        { id: 'explore', visible: true, order: 1 },
        { id: 'notifications', visible: true, order: 2 },
        { id: 'profile', visible: true, order: 3 },
      ],
      fabPosition: 'center',
      fabSize: 'medium',
      setEnabled: (enabled) => set({ enabled }),
      setFabShape: (shape) => set({ fabShape: shape }),
      setFabAnimation: (animation) => set({ fabAnimation: animation }),
      setShowLabels: (show) => set({ showLabels: show }),
      setHapticFeedback: (enabled) => set({ hapticFeedback: enabled }),
      setBarBlur: (blur) => set({ barBlur: blur }),
      setIconSize: (size) => set({ iconSize: size }),
      setActiveIndicator: (indicator) => set({ activeIndicator: indicator }),
      setHideInactive: (hide) => set({ hideInactive: hide }),
      setCompactMode: (compact) => set({ compactMode: compact }),
      setTabTransition: (transition) => set({ tabTransition: transition }),
      setTabVisibility: (id, visible) => 
        set((state) => ({
          tabs: state.tabs.map(tab => 
            tab.id === id ? { ...tab, visible } : tab
          )
        })),
      reorderTabs: (tabs) => set({ tabs }),
      addTab: (id) =>
        set((state) => {
          if (state.tabs.length >= 4) return state
          if (state.tabs.find(tab => tab.id === id)) return state
          const newTab: TabConfig = {
            id,
            visible: true,
            order: state.tabs.length,
          }
          return { tabs: [...state.tabs, newTab] }
        }),
      removeTab: (id) =>
        set((state) => {
          const filteredTabs = state.tabs.filter(tab => tab.id !== id)
          // Пересчитываем order после удаления
          const reorderedTabs = filteredTabs.map((tab, idx) => ({ ...tab, order: idx }))
          return { tabs: reorderedTabs }
        }),
      setFabPosition: (position) => set({ fabPosition: position }),
      setFabSize: (size) => set({ fabSize: size }),
    }),
    {
      name: 'bottom-bar-settings',
    }
  )
)
