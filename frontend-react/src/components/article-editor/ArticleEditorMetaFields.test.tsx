import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ArticleEditorMetaFields } from './ArticleEditorMetaFields'
import { createTestQueryClient, AllThemesProvider } from '@/test/test-utils'
import { QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const hubGroupsFixture = [
  {
    id: 'group-1',
    name: 'Frontend',
    hubs: [
      { id: 'hub-1', name: 'React', slug: 'react' },
      { id: 'hub-2', name: 'Vue', slug: 'vue' },
    ],
  },
]

const hubGroupsFixtureFour = [
  {
    id: 'group-1',
    name: 'Frontend',
    hubs: [
      { id: 'hub-1', name: 'React', slug: 'react' },
      { id: 'hub-2', name: 'Vue', slug: 'vue' },
      { id: 'hub-3', name: 'Svelte', slug: 'svelte' },
      { id: 'hub-4', name: 'Angular', slug: 'angular' },
    ],
  },
]

let mockHubGroupsData: typeof hubGroupsFixture = hubGroupsFixture

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  return {
    ...actual,
    useQuery: (opts: { queryKey: unknown[] }) => {
      const key = opts.queryKey?.[0]
      if (key === 'hub-groups-with-hubs') {
        return {
          data: mockHubGroupsData,
          isLoading: false,
          error: null,
        }
      }
      return (actual.useQuery as typeof import('@tanstack/react-query').useQuery)(opts as never)
    },
  }
})

const defaultProps = {
  tags: [],
  tagInput: '',
  onTagInputChange: vi.fn(),
  onAddTag: vi.fn(),
  onRemoveTag: vi.fn(),
  difficulty: 'beginner' as const,
  onDifficultyChange: vi.fn(),
}

function renderMetaFields(props: Partial<typeof defaultProps> = {}) {
  const queryClient = createTestQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <ArticleEditorMetaFields {...defaultProps} {...props} />
    </QueryClientProvider>
  )
}

describe('ArticleEditorMetaFields', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders tags and difficulty sections', () => {
    renderMetaFields({ tags: ['test-tag'] })
    expect(screen.getByText('#test-tag')).toBeInTheDocument()
    expect(screen.getByText('createArticle.difficultyLabel')).toBeInTheDocument()
  })

  it('shows hub selector when onHubIdsChange is provided', () => {
    renderMetaFields({ onHubIdsChange: vi.fn(), selectedHubIds: [] })
    expect(screen.getByText('createArticle.hubsLabel')).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('Vue')).toBeInTheDocument()
  })

  it('calls onHubIdsChange with added hub id when clicking unselected hub', () => {
    const onHubIdsChange = vi.fn()
    renderMetaFields({ onHubIdsChange, selectedHubIds: [] })
    fireEvent.click(screen.getByText('React'))
    expect(onHubIdsChange).toHaveBeenCalledTimes(1)
    expect(onHubIdsChange).toHaveBeenCalledWith(['hub-1'])
  })

  it('calls onHubIdsChange with hub removed when clicking selected hub', () => {
    const onHubIdsChange = vi.fn()
    renderMetaFields({ onHubIdsChange, selectedHubIds: ['hub-1'] })
    fireEvent.click(screen.getByText('React'))
    expect(onHubIdsChange).toHaveBeenCalledTimes(1)
    expect(onHubIdsChange).toHaveBeenCalledWith([])
  })

  it('does not show hub section when onHubIdsChange is not provided', () => {
    renderMetaFields({ selectedHubIds: [] })
    expect(screen.queryByText('createArticle.hubsLabel')).not.toBeInTheDocument()
  })

  it('does not call onHubIdsChange with 4 hubs when 3 already selected and clicking unselected hub', () => {
    mockHubGroupsData = hubGroupsFixtureFour
    const onHubIdsChange = vi.fn()
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ArticleEditorMetaFields
          {...defaultProps}
          onHubIdsChange={onHubIdsChange}
          selectedHubIds={['hub-1', 'hub-2', 'hub-3']}
        />
      </QueryClientProvider>
    )
    fireEvent.click(screen.getByText('Angular'))
    expect(onHubIdsChange).not.toHaveBeenCalled()
    mockHubGroupsData = hubGroupsFixture
  })
})
