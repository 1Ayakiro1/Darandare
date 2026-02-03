import { useLocation } from 'react-router-dom'

const BAR_HEIGHT = 2

/**
 * Тонкий прогресс-бар сверху экрана при смене маршрута.
 * Один цикл анимации (рост → пауза → исчезновение) в keyframes, без второго setState.
 */
export function RouteChangeProgress() {
  const location = useLocation()

  return (
    <div
      role="progressbar"
      aria-hidden="true"
      className="fixed left-0 top-0 z-[50] w-full overflow-hidden bg-transparent pointer-events-none"
      style={{ height: `${BAR_HEIGHT}px` } as React.CSSProperties}
    >
      <div
        key={location.key}
        className="h-full w-full rounded-full bg-primary/90 animate-route-progress origin-left"
      />
    </div>
  )
}
