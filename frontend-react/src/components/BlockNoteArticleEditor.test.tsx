import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@/test/test-utils'
import { BlockNoteArticleEditor } from './BlockNoteArticleEditor'
import { useBlocknoteEditorSettingsStore } from '@/stores/blocknoteEditorSettingsStore'

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key, language: 'en' }),
}))

vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: () => false,
}))

vi.mock('@/stores/themeStore', () => ({
  useThemeStore: (selector: (s: { resolvedTheme: string }) => string) =>
    selector({ resolvedTheme: 'light' }),
}))

const mockEditor = { document: [], _tiptapEditor: null }
vi.mock('@blocknote/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@blocknote/react')>()
  return {
    ...actual,
    useCreateBlockNote: () => mockEditor,
    SideMenuController: ({ children }: { children?: React.ReactNode }) => (
      <div data-testid="side-menu-controller">{children}</div>
    ),
    SuggestionMenuController: () => null,
  }
})

vi.mock('@blocknote/shadcn', () => ({
  BlockNoteView: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="blocknote-view">{children}</div>
  ),
}))

vi.mock('@/components/editor/slashMenuWithAllHeadings', () => ({
  getSlashMenuItemsWithAllHeadings: () => [],
  filterSlashMenuItems: (_: unknown, q: string) => [],
}))

describe('BlockNoteArticleEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useBlocknoteEditorSettingsStore.getState().resetSettings()
  })

  it('renders wrapper with role="region" and aria-label from editor.articleContentRegionLabel', () => {
    render(<BlockNoteArticleEditor onUploadMedia={async () => ''} />)
    const region = screen.getByRole('region', { name: 'editor.articleContentRegionLabel' })
    expect(region).toBeInTheDocument()
  })

  it('renders SideMenuController when not mobile and sideMenu is true in store', () => {
    useBlocknoteEditorSettingsStore.getState().setSideMenu(true)
    render(<BlockNoteArticleEditor onUploadMedia={async () => ''} />)
    expect(screen.getByTestId('side-menu-controller')).toBeInTheDocument()
  })

  it('does not render SideMenuController when sideMenu is false in store', () => {
    useBlocknoteEditorSettingsStore.getState().setSideMenu(false)
    render(<BlockNoteArticleEditor onUploadMedia={async () => ''} />)
    expect(screen.queryByTestId('side-menu-controller')).not.toBeInTheDocument()
  })
})
