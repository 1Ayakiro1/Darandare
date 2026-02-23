import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@/test/test-utils'
import { EditorSettings } from './EditorSettings'

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe('EditorSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders four editor setting toggles with labels from settings.editor', () => {
    render(<EditorSettings />)
    expect(screen.getByText('settings.editor.spellcheck')).toBeInTheDocument()
    expect(screen.getByText('settings.editor.formattingToolbar')).toBeInTheDocument()
    expect(screen.getByText('settings.editor.linkToolbar')).toBeInTheDocument()
    expect(screen.getByText('settings.editor.sideMenu')).toBeInTheDocument()
  })

  it('renders reset button', () => {
    render(<EditorSettings />)
    const resetButton = screen.getByRole('button', { name: 'settings.editor.resetToDefaults' })
    expect(resetButton).toBeInTheDocument()
  })
})
