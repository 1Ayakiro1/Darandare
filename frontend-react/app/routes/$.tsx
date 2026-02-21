import { useRouteError, isRouteErrorResponse } from 'react-router'

export function ErrorBoundary() {
  const error = useRouteError()
  if (isRouteErrorResponse(error)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-4">
        <h1 className="text-2xl font-semibold">{error.status} {error.statusText}</h1>
        <p>{error.data?.message ?? 'Page not found'}</p>
      </div>
    )
  }
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-4">
      <h1 className="text-2xl font-semibold">Error</h1>
      <p>{error instanceof Error ? error.message : 'Something went wrong'}</p>
    </div>
  )
}

export default function CatchAll() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-4">
      <h1 className="text-2xl font-semibold">404</h1>
      <p>Page not found</p>
    </div>
  )
}
