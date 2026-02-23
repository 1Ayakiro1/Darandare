import { beforeEach, describe, expect, it } from 'vitest'
import { useBlocknoteEditorSettingsStore } from './blocknoteEditorSettingsStore'

describe('blocknoteEditorSettingsStore', () => {
  beforeEach(() => {
    useBlocknoteEditorSettingsStore.getState().resetSettings()
  })

  it('has default values', () => {
    const state = useBlocknoteEditorSettingsStore.getState()
    expect(state.spellcheck).toBe(true)
    expect(state.formattingToolbar).toBe(true)
    expect(state.linkToolbar).toBe(true)
    expect(state.sideMenu).toBe(true)
  })

  it('setSpellcheck updates spellcheck', () => {
    useBlocknoteEditorSettingsStore.getState().setSpellcheck(false)
    expect(useBlocknoteEditorSettingsStore.getState().spellcheck).toBe(false)
  })

  it('setFormattingToolbar updates formattingToolbar', () => {
    useBlocknoteEditorSettingsStore.getState().setFormattingToolbar(false)
    expect(useBlocknoteEditorSettingsStore.getState().formattingToolbar).toBe(false)
  })

  it('setLinkToolbar updates linkToolbar', () => {
    useBlocknoteEditorSettingsStore.getState().setLinkToolbar(false)
    expect(useBlocknoteEditorSettingsStore.getState().linkToolbar).toBe(false)
  })

  it('setSideMenu updates sideMenu', () => {
    useBlocknoteEditorSettingsStore.getState().setSideMenu(false)
    expect(useBlocknoteEditorSettingsStore.getState().sideMenu).toBe(false)
  })

  it('resetSettings restores defaults', () => {
    useBlocknoteEditorSettingsStore.getState().setSpellcheck(false)
    useBlocknoteEditorSettingsStore.getState().setSideMenu(false)
    useBlocknoteEditorSettingsStore.getState().resetSettings()
    expect(useBlocknoteEditorSettingsStore.getState().spellcheck).toBe(true)
    expect(useBlocknoteEditorSettingsStore.getState().sideMenu).toBe(true)
  })
})
