import { describe, it, expect } from 'vitest'
import { getParentPath, SECOND_PANEL_CONFIG } from './constants'

describe('getParentPath', () => {
  it('returns null for /community root', () => {
    expect(getParentPath('/community')).toBe(null)
    expect(getParentPath('/community/')).toBe(null)
  })

  it('returns /community for settings list', () => {
    expect(getParentPath('/community/settings')).toBe('/community')
    expect(getParentPath('/community/settings?foo=1')).toBe('/community')
  })

  it('returns /community/settings for settings subsection', () => {
    expect(getParentPath('/community/settings/profile')).toBe('/community/settings')
    expect(getParentPath('/community/settings/appearance')).toBe('/community/settings')
  })

  it('returns /community for community section roots', () => {
    expect(getParentPath('/community/articles')).toBe('/community')
    expect(getParentPath('/community/posts')).toBe('/community')
    expect(getParentPath('/community/discussions')).toBe('/community')
    expect(getParentPath('/community/notifications')).toBe('/community')
    expect(getParentPath('/community/more')).toBe('/community')
  })

  it('returns /community/articles for article detail and create', () => {
    expect(getParentPath('/community/articles/123')).toBe('/community/articles')
    expect(getParentPath('/community/articles/create')).toBe('/community/articles')
    expect(getParentPath('/community/articles/trending')).toBe('/community/articles')
    expect(getParentPath('/community/feed-settings')).toBe('/community/articles')
  })

  it('returns /community/articles/:id for article edit', () => {
    expect(getParentPath('/community/articles/123/edit')).toBe('/community/articles/123')
  })

  it('returns /community/posts for posts subpaths', () => {
    expect(getParentPath('/community/posts/catalog')).toBe('/community/posts')
    expect(getParentPath('/community/posts/abc')).toBe('/community/posts')
  })

  it('returns /community/blogs for blog subpaths, /community/posts for blogs root', () => {
    expect(getParentPath('/community/blogs')).toBe('/community/posts')
    expect(getParentPath('/community/blogs/create')).toBe('/community/blogs')
    expect(getParentPath('/community/blogs/some-slug')).toBe('/community/blogs')
  })

  it('returns /community/discussions for discussions subpaths', () => {
    expect(getParentPath('/community/discussions/create')).toBe('/community/discussions')
    expect(getParentPath('/community/discussions/xyz')).toBe('/community/discussions')
  })

  it('returns /community/articles for collections, /community/collections for collection detail', () => {
    expect(getParentPath('/community/collections')).toBe('/community/articles')
    expect(getParentPath('/community/collections/abc')).toBe('/community/collections')
  })

  it('returns /community for bookmarks and drafts', () => {
    expect(getParentPath('/community/bookmarks')).toBe('/community')
    expect(getParentPath('/community/drafts')).toBe('/community/articles')
  })

  it('returns /community/more for More section paths', () => {
    expect(getParentPath('/news')).toBe('/community/more')
    expect(getParentPath('/rules')).toBe('/community/more')
    expect(getParentPath('/faq')).toBe('/community/more')
    expect(getParentPath('/help')).toBe('/community/more')
    expect(getParentPath('/social')).toBe('/community/more')
  })

  it('returns /community for profile page', () => {
    expect(getParentPath('/profile/user-123')).toBe('/community')
  })

  it('returns null for /admin root', () => {
    expect(getParentPath('/admin')).toBe(null)
    expect(getParentPath('/admin/')).toBe(null)
  })

  it('returns parent for admin subpaths', () => {
    expect(getParentPath('/admin/dashboard')).toBe('/admin')
    expect(getParentPath('/admin/users')).toBe('/admin')
    expect(getParentPath('/admin/users/abc')).toBe('/admin/users')
  })

  it('ignores query and normalizes trailing slash', () => {
    expect(getParentPath('/community/settings/profile?tab=1')).toBe('/community/settings')
    expect(getParentPath('/community/settings/')).toBe('/community')
  })

  it('returns realm-prefixed parent for realm-prefixed pathnames', () => {
    expect(getParentPath('/it/community/settings')).toBe('/it/community')
    expect(getParentPath('/it/community/settings/profile')).toBe('/it/community/settings')
    expect(getParentPath('/science/community/articles')).toBe('/science/community')
    expect(getParentPath('/science/community/articles/123')).toBe('/science/community/articles')
    expect(getParentPath('/life/community')).toBe(null)
    expect(getParentPath('/life/community/posts/catalog')).toBe('/life/community/posts')
  })

  it('has expected home-section items in second panel config', () => {
    const homeItems = SECOND_PANEL_CONFIG.home
    const paths = homeItems.map((item) => item.path)
    expect(paths).toEqual([
      '/community',
      '/for-you',
      '/community/bookmarks',
      '/community/discussions?sort=active',
    ])
  })
})
