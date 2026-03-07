import { describe, it, expect } from 'vitest'
import { queryKeys, DEFAULT_STALE_TIME, DEFAULT_GC_TIME, LONG_GC_TIME } from './queryConstants'

describe('queryConstants', () => {
  describe('time constants', () => {
    it('DEFAULT_STALE_TIME is 5 minutes in ms', () => {
      expect(DEFAULT_STALE_TIME).toBe(5 * 60 * 1000)
    })
    it('DEFAULT_GC_TIME is 10 minutes in ms', () => {
      expect(DEFAULT_GC_TIME).toBe(10 * 60 * 1000)
    })
    it('LONG_GC_TIME is 30 minutes in ms', () => {
      expect(LONG_GC_TIME).toBe(30 * 60 * 1000)
    })
  })

  describe('queryKeys', () => {
    it('realms returns expected key', () => {
      expect(queryKeys.realms()).toEqual(['realms'])
    })
    it('subscribedHubIds returns expected key with realm', () => {
      expect(queryKeys.subscribedHubIds()).toEqual(['subscribed-hub-ids', ''])
      expect(queryKeys.subscribedHubIds('it')).toEqual(['subscribed-hub-ids', 'it'])
    })
    it('hubGroupsWithHubs returns expected key with realm', () => {
      expect(queryKeys.hubGroupsWithHubs()).toEqual(['hub-groups-with-hubs', ''])
    })
    it('hubBySlug returns key with realm and slug', () => {
      expect(queryKeys.hubBySlug(undefined, 'react')).toEqual(['hub-by-slug', '', 'react'])
      expect(queryKeys.hubBySlug('it', 'react')).toEqual(['hub-by-slug', 'it', 'react'])
    })
    it('hubById returns key with id', () => {
      expect(queryKeys.hubById('hub-uuid')).toEqual(['hub-by-id', 'hub-uuid'])
    })
    it('articles returns expected key with realm', () => {
      expect(queryKeys.articles()).toEqual(['articles', ''])
      expect(queryKeys.articles('it')).toEqual(['articles', 'it'])
    })
    it('articlesHub includes realm, hubId and optional sort', () => {
      expect(queryKeys.articlesHub(undefined, 'hub-1')).toEqual(['articles', '', 'hub', 'hub-1', undefined])
      expect(queryKeys.articlesHub('it', 'hub-1', 'newest')).toEqual(['articles', 'it', 'hub', 'hub-1', 'newest'])
      expect(queryKeys.articlesHub(undefined, undefined)).toEqual(['articles', '', 'hub', undefined, undefined])
    })
    it('posts returns expected key with realm', () => {
      expect(queryKeys.posts()).toEqual(['posts', ''])
    })
    it('postsHub includes realm, hubId and optional sort', () => {
      expect(queryKeys.postsHub(undefined, 'hub-1')).toEqual(['posts', '', 'hub', 'hub-1', undefined])
      expect(queryKeys.postsHub('it', 'hub-1', 'popular')).toEqual(['posts', 'it', 'hub', 'hub-1', 'popular'])
    })
    it('postsList returns key with realm and all params', () => {
      expect(queryKeys.postsList(undefined, 1, 10, 'newest', '', null, undefined)).toEqual([
        'posts',
        '',
        1,
        10,
        'newest',
        '',
        null,
        undefined,
      ])
    })
    it('subscribedHubs returns expected key with realm', () => {
      expect(queryKeys.subscribedHubs()).toEqual(['subscribed-hubs', ''])
    })
    it('article returns key with id only when userId is absent', () => {
      expect(queryKeys.article('art-1')).toEqual(['article', 'art-1'])
      expect(queryKeys.article('art-1', null)).toEqual(['article', 'art-1'])
      expect(queryKeys.article('art-1', undefined)).toEqual(['article', 'art-1'])
    })
    it('article returns key with id and userId when userId is present', () => {
      expect(queryKeys.article('art-1', 'user-1')).toEqual(['article', 'art-1', 'user-1'])
    })
    it('trendingArticlesSnapshot returns key with realm, period and optional userId', () => {
      expect(queryKeys.trendingArticlesSnapshot(undefined, '7d')).toEqual(['trending-articles-snapshot', '', '7d', undefined])
      expect(queryKeys.trendingArticlesSnapshot('it', '7d', 'u1')).toEqual(['trending-articles-snapshot', 'it', '7d', 'u1'])
    })
    it('trendingAuthorsSnapshot returns key with realm and period', () => {
      expect(queryKeys.trendingAuthorsSnapshot(undefined, '30d')).toEqual(['trending-authors-snapshot', '', '30d'])
    })
    it('trendingArticlesSnapshotPrefix and trendingAuthorsSnapshotPrefix return prefix keys with realm', () => {
      expect(queryKeys.trendingArticlesSnapshotPrefix()).toEqual(['trending-articles-snapshot', ''])
      expect(queryKeys.trendingAuthorsSnapshotPrefix()).toEqual(['trending-authors-snapshot', ''])
    })
    it('blogsCatalog returns key with realm and catalog params', () => {
      expect(queryKeys.blogsCatalog('it', '', [], 'newest', 1)).toEqual(['blogs', 'catalog', 'it', '', '', 'newest', 1])
      expect(queryKeys.blogsCatalog(undefined, 'q', ['hub-1'], 'subscribers', 2)).toEqual(['blogs', 'catalog', '', 'q', 'hub-1', 'subscribers', 2])
    })
    it('blogsPrefix returns prefix for invalidation', () => {
      expect(queryKeys.blogsPrefix()).toEqual(['blogs'])
    })
  })
})
