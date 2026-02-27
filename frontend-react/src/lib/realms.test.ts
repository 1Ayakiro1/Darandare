import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  REALM_SLUGS,
  REALMS,
  isValidRealmSlug,
  DEFAULT_REALM_SLUG,
  getLastRealmSlug,
  setLastRealmSlug,
  getProfilePath,
  normalizeCommunityPathname,
  LAST_REALM_STORAGE_KEY,
} from './realms'

describe('realms', () => {
  describe('normalizeCommunityPathname', () => {
    it('strips realm prefix so path becomes /community/...', () => {
      expect(normalizeCommunityPathname('/it/community')).toBe('/community')
      expect(normalizeCommunityPathname('/it/community/')).toBe('/community/')
      expect(normalizeCommunityPathname('/it/community/settings')).toBe('/community/settings')
      expect(normalizeCommunityPathname('/science/community/articles')).toBe('/community/articles')
      expect(normalizeCommunityPathname('/life/community/posts/123')).toBe('/community/posts/123')
    })

    it('leaves path unchanged when no realm prefix', () => {
      expect(normalizeCommunityPathname('/community')).toBe('/community')
      expect(normalizeCommunityPathname('/community/settings')).toBe('/community/settings')
      expect(normalizeCommunityPathname('/admin')).toBe('/admin')
      expect(normalizeCommunityPathname('/auth')).toBe('/auth')
    })

    it('does not strip single segment that is not a realm slug', () => {
      expect(normalizeCommunityPathname('/other/community')).toBe('/other/community')
    })
  })

  describe('REALM_SLUGS and REALMS', () => {
    it('exposes it, science, life as slugs', () => {
      expect(REALM_SLUGS).toEqual(['it', 'science', 'life'])
    })

    it('REALMS has name and sortOrder for each slug', () => {
      expect(REALMS).toHaveLength(3)
      expect(REALMS.map((r) => r.slug)).toEqual(['it', 'science', 'life'])
      REALMS.forEach((r) => {
        expect(typeof r.name).toBe('string')
        expect(typeof r.sortOrder).toBe('number')
      })
    })
  })

  describe('isValidRealmSlug', () => {
    it('returns true for it, science, life', () => {
      expect(isValidRealmSlug('it')).toBe(true)
      expect(isValidRealmSlug('science')).toBe(true)
      expect(isValidRealmSlug('life')).toBe(true)
    })

    it('returns false for other strings', () => {
      expect(isValidRealmSlug('')).toBe(false)
      expect(isValidRealmSlug('other')).toBe(false)
      expect(isValidRealmSlug('IT')).toBe(false)
      expect(isValidRealmSlug('science ')).toBe(false)
    })
  })

  describe('getLastRealmSlug / setLastRealmSlug', () => {
    beforeEach(() => {
      const store: Record<string, string> = {}
      vi.stubGlobal('localStorage', {
        getItem: (key: string) => store[key] ?? null,
        setItem: (key: string, value: string) => {
          store[key] = value
        },
        removeItem: (key: string) => {
          delete store[key]
        },
        clear: () => {
          Object.keys(store).forEach((k) => delete store[k])
        },
        get length() {
          return Object.keys(store).length
        },
        key: () => null,
      })
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('returns null when key is missing', () => {
      expect(getLastRealmSlug()).toBe(null)
    })

    it('returns slug when valid value is stored', () => {
      setLastRealmSlug('science')
      expect(getLastRealmSlug()).toBe('science')
      setLastRealmSlug('life')
      expect(getLastRealmSlug()).toBe('life')
    })

    it('returns null when stored value is invalid', () => {
      localStorage.setItem(LAST_REALM_STORAGE_KEY, 'invalid')
      expect(getLastRealmSlug()).toBe(null)
    })
  })

  describe('DEFAULT_REALM_SLUG', () => {
    it('is a valid realm slug', () => {
      expect(isValidRealmSlug(DEFAULT_REALM_SLUG)).toBe(true)
    })
  })

  describe('getProfilePath', () => {
    it('returns /:realm/profile/:userId for given realm slug', () => {
      expect(getProfilePath('it', 'user-123')).toBe('/it/profile/user-123')
      expect(getProfilePath('science', 'abc')).toBe('/science/profile/abc')
      expect(getProfilePath('life', 'uuid-456')).toBe('/life/profile/uuid-456')
    })

    it('falls back to default realm when realmSlug is null', () => {
      expect(getProfilePath(null, 'user-1')).toBe(`/${DEFAULT_REALM_SLUG}/profile/user-1`)
    })
  })
})
