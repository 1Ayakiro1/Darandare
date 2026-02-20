import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from './card'

describe('Card', () => {
  it('renders Card with children', () => {
    render(
      <Card>
        <span data-testid="child">Content</span>
      </Card>
    )
    expect(screen.getByTestId('child')).toBeInTheDocument()
  })

  it('renders CardHeader, CardTitle, CardDescription, CardContent, CardFooter', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Description text</CardDescription>
        </CardHeader>
        <CardContent>Body content</CardContent>
        <CardFooter>Footer content</CardFooter>
      </Card>
    )
    expect(screen.getByRole('heading', { name: /title/i })).toBeInTheDocument()
    expect(screen.getByText(/description text/i)).toBeInTheDocument()
    expect(screen.getByText(/body content/i)).toBeInTheDocument()
    expect(screen.getByText(/footer content/i)).toBeInTheDocument()
  })
})
