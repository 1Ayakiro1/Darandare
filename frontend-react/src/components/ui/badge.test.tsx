import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Badge } from './badge'

describe('Badge', () => {
  it('renders children', () => {
    render(<Badge>Tag</Badge>)
    expect(screen.getByText('Tag')).toBeInTheDocument()
  })

  it('applies variant class when variant is destructive', () => {
    const { container } = render(<Badge variant="destructive">Error</Badge>)
    expect(container.firstChild?.className).toMatch(/bg-destructive/)
  })
})
