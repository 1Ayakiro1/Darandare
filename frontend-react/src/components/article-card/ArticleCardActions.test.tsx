import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ArticleCardActions } from './ArticleCardActions'

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('ArticleCardActions', () => {
  it('renders icon-only buttons with aria-labels', () => {
    render(
      <ArticleCardActions
        articleId="art-1"
        title="Test"
        commentsCount={5}
        isBookmarked={false}
      />
    )

    expect(screen.getByLabelText('article.actions.save')).toBeInTheDocument()
    expect(screen.getByLabelText('article.actions.share')).toBeInTheDocument()
    expect(screen.getByLabelText('article.actions.comments')).toBeInTheDocument()
  })

  it('calls callbacks when buttons are clicked', () => {
    const onToggleBookmark = vi.fn()
    const onShare = vi.fn()
    const onOpenComments = vi.fn()

    render(
      <ArticleCardActions
        articleId="art-1"
        title="Test"
        commentsCount={0}
        isBookmarked={false}
        onToggleBookmark={onToggleBookmark}
        onShare={onShare}
        onOpenComments={onOpenComments}
      />
    )

    fireEvent.click(screen.getByLabelText('article.actions.save'))
    fireEvent.click(screen.getByLabelText('article.actions.share'))
    fireEvent.click(screen.getByLabelText('article.actions.comments'))

    expect(onToggleBookmark).toHaveBeenCalledTimes(1)
    expect(onShare).toHaveBeenCalledTimes(1)
    expect(onOpenComments).toHaveBeenCalledTimes(1)
  })
})

