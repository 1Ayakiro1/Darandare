import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useHotkeysStore, matchKeyCombo, type HotkeyActionId } from '@/stores/hotkeysStore'
import { useAuthStore } from '@/stores/authStore'
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm'
import { getProfilePath } from '@/lib/realms'
import { useThemeStore } from '@/stores/themeStore'

function isInputLike(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export function HotkeysListener() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmSlug = useRealmSlugOrDefault()
  const keybinds = useHotkeysStore((s) => s.keybinds)
  const user = useAuthStore((s) => s.user)
  const { resolvedTheme, setTheme } = useThemeStore((s) => ({
    resolvedTheme: s.resolvedTheme,
    setTheme: s.setTheme,
  }))

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputLike(e.target)) return

      const run = (action: HotkeyActionId) => {
        e.preventDefault()
        e.stopPropagation()
        switch (action) {
          case 'createPost':
            navigate(`${communityBase}/articles/create`)
            break
          case 'goToForum':
            navigate(`${communityBase}/articles`)
            break
          case 'goToNotifications':
            navigate(`${communityBase}/notifications`)
            break
          case 'goToReadingList':
            navigate(`${communityBase}/reading-list`)
            break
          case 'goToSettings':
            navigate(`${communityBase}/settings/profile`)
            break
          case 'goToProfile':
            if (user?.uuid || user?.id) {
              const profileUserId = user.uuid ?? String(user.id)
              navigate(getProfilePath(realmSlug, profileUserId))
            }
            break
          case 'toggleTheme':
            setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
            break
        }
      }

      const actions: HotkeyActionId[] = [
        'createPost',
        'goToForum',
        'goToNotifications',
        'goToReadingList',
        'goToSettings',
        'goToProfile',
        'toggleTheme',
      ]
      for (const action of actions) {
        const combo = keybinds[action]
        if (combo && matchKeyCombo(combo, e)) {
          run(action)
          return
        }
      }
    }

    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [navigate, communityBase, realmSlug, keybinds, user?.id, resolvedTheme, setTheme])

  return null
}
