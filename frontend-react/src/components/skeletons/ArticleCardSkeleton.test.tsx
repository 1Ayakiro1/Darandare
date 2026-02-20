import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ArticleCardSkeleton } from './ArticleCardSkeleton'

describe('ArticleCardSkeleton', () => {
  it('renders without crashing', () => {
    render(<ArticleCardSkeleton />)
  })

  it('renders a card with skeleton placeholders', () => {
    const { container } = render(<ArticleCardSkeleton />)
    const card = container.querySelector('[class*="rounded"]')
    expect(card).toBeTruthy()
    const skeletons = container.querySelectorAll('[class*="animate-pulse"]')
    expect(skeletons.length).toBeGreaterThan(0)
  })
})
