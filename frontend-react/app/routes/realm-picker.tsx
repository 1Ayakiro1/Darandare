import { lazy, Suspense } from 'react'
const RealmPickerPage = lazy(() => import('@/pages/RealmPickerPage'))
export default function RealmPicker() {
  return (
    <Suspense fallback={null}>
      <RealmPickerPage />
    </Suspense>
  )
}
