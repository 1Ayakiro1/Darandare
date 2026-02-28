/**
 * Global trigger for the settings gear spin animation.
 * Used when navigating to settings from a route that uses a different layout
 * (e.g. _appshell/for-you or admin): the current layout unmounts, so we run
 * the animation in a root-level portal that survives the transition.
 */
import { create } from 'zustand'

export type GearAnimationRect = { top: number; left: number; width: number; height: number }

type GearAnimationState = {
  rect: GearAnimationRect | null
  /** Trigger animation at this rect; portal (in root) will run it and clear. */
  playAt: (rect: GearAnimationRect) => void
  clear: () => void
}

export const useGearAnimationStore = create<GearAnimationState>((set) => ({
  rect: null,
  playAt: (rect) => set({ rect }),
  clear: () => set({ rect: null }),
}))
