import * as React from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

interface AllThemesProviderProps {
  children: React.ReactNode
  queryClient?: QueryClient
  initialEntries?: string[]
}

function AllThemesProvider({
  children,
  queryClient = createTestQueryClient(),
  initialEntries = ['/'],
}: AllThemesProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

function customRender(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & {
    queryClient?: QueryClient
    initialEntries?: string[]
  }
) {
  const { queryClient, initialEntries, ...renderOptions } = options ?? {}
  return render(ui, {
    wrapper: ({ children }) => (
      <AllThemesProvider queryClient={queryClient} initialEntries={initialEntries}>
        {children}
      </AllThemesProvider>
    ),
    ...renderOptions,
  })
}

export { customRender as render, createTestQueryClient, AllThemesProvider }
