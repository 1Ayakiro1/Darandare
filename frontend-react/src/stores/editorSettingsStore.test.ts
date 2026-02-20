import { describe, it, expect, beforeEach } from 'vitest'
import { useEditorSettingsStore } from './editorSettingsStore'

describe('editorSettingsStore', () => {
  beforeEach(() => {
    useEditorSettingsStore.getState().resetSettings()
  })

  it('has default toolbarPosition left', () => {
    expect(useEditorSettingsStore.getState().toolbarPosition).toBe('left')
  })

  it('setToolbarPosition updates state', () => {
    useEditorSettingsStore.getState().setToolbarPosition('right')
    expect(useEditorSettingsStore.getState().toolbarPosition).toBe('right')
  })

  it('setToolbarButton updates visibility', () => {
    useEditorSettingsStore.getState().setToolbarButton('bold', false)
    expect(useEditorSettingsStore.getState().toolbarButtons.bold).toBe(false)
  })

  it('setHotkey updates hotkey and getHotkey returns it', () => {
    useEditorSettingsStore.getState().setHotkey('bold', 'Ctrl+X')
    expect(useEditorSettingsStore.getState().getHotkey('bold')).toBe('Ctrl+X')
  })

  it('setToolbarFloating merges partial floating state', () => {
    useEditorSettingsStore.getState().setToolbarFloating({ width: 100 })
    expect(useEditorSettingsStore.getState().toolbarFloating.width).toBe(100)
  })

  it('setEnableSnapToEdge updates state', () => {
    useEditorSettingsStore.getState().setEnableSnapToEdge(false)
    expect(useEditorSettingsStore.getState().enableSnapToEdge).toBe(false)
  })

  it('resetSettings restores defaults', () => {
    useEditorSettingsStore.getState().setToolbarPosition('bottom')
    useEditorSettingsStore.getState().setToolbarButton('italic', false)
    useEditorSettingsStore.getState().resetSettings()
    expect(useEditorSettingsStore.getState().toolbarPosition).toBe('left')
    expect(useEditorSettingsStore.getState().toolbarButtons.italic).toBe(true)
  })
})
