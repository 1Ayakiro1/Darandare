import { lazy, Suspense } from 'react'
const RulesPage = lazy(() => import('@/pages/RulesPage'))
export default function RulesIndex() {
  return <Suspense fallback={null}><RulesPage /></Suspense>
}
