import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface BlocknoteEditorSettings {
  spellcheck: boolean
  formattingToolbar: boolean
  linkToolbar: boolean
  sideMenu: boolean
}

const defaultSettings: BlocknoteEditorSettings = {
  spellcheck: true,
  formattingToolbar: true,
  linkToolbar: true,
  sideMenu: true,
}

/** Internal version for future persist migrations; not user-configurable. */
const STORAGE_VERSION = 1

interface BlocknoteEditorSettingsStore extends BlocknoteEditorSettings {
  _storageVersion: number
  setSpellcheck: (value: boolean) => void
  setFormattingToolbar: (value: boolean) => void
  setLinkToolbar: (value: boolean) => void
  setSideMenu: (value: boolean) => void
  resetSettings: () => void
}

export const useBlocknoteEditorSettingsStore = create<BlocknoteEditorSettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      _storageVersion: STORAGE_VERSION,
      setSpellcheck: (value) => set({ spellcheck: value }),
      setFormattingToolbar: (value) => set({ formattingToolbar: value }),
      setLinkToolbar: (value) => set({ linkToolbar: value }),
      setSideMenu: (value) => set({ sideMenu: value }),
      resetSettings: () => set(defaultSettings),
    }),
    // Key: blocknote-editor-settings. When adding/removing fields later, check _storageVersion and run migration in a custom storage or on rehydration.
    { name: 'blocknote-editor-settings' }
  )
)
