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
    it('subscribedHubIds returns expected key', () => {
      expect(queryKeys.subscribedHubIds()).toEqual(['subscribed-hub-ids'])
    })
    it('hubGroupsWithHubs returns expected key', () => {
      expect(queryKeys.hubGroupsWithHubs()).toEqual(['hub-groups-with-hubs'])
    })
    it('hubBySlug returns key with slug', () => {
      expect(queryKeys.hubBySlug('react')).toEqual(['hub-by-slug', 'react'])
    })
    it('hubById returns key with id', () => {
      expect(queryKeys.hubById('hub-uuid')).toEqual(['hub-by-id', 'hub-uuid'])
    })
    it('articles returns expected key', () => {
      expect(queryKeys.articles()).toEqual(['articles'])
    })
    it('articlesHub includes hubId and optional sort', () => {
      expect(queryKeys.articlesHub('hub-1')).toEqual(['articles', 'hub', 'hub-1', undefined])
      expect(queryKeys.articlesHub('hub-1', 'newest')).toEqual(['articles', 'hub', 'hub-1', 'newest'])
      expect(queryKeys.articlesHub(undefined)).toEqual(['articles', 'hub', undefined, undefined])
    })
    it('posts returns expected key', () => {
      expect(queryKeys.posts()).toEqual(['posts'])
    })
    it('postsHub includes hubId and optional sort', () => {
      expect(queryKeys.postsHub('hub-1')).toEqual(['posts', 'hub', 'hub-1', undefined])
      expect(queryKeys.postsHub('hub-1', 'popular')).toEqual(['posts', 'hub', 'hub-1', 'popular'])
    })
    it('postsList returns key with all params', () => {
      expect(queryKeys.postsList(1, 10, 'newest', '', null, undefined)).toEqual([
        'posts',
        1,
        10,
        'newest',
        '',
        null,
        undefined,
      ])
    })
    it('subscribedHubs returns expected key', () => {
      expect(queryKeys.subscribedHubs()).toEqual(['subscribed-hubs'])
    })
    it('article returns key with id only when userId is absent', () => {
      expect(queryKeys.article('art-1')).toEqual(['article', 'art-1'])
      expect(queryKeys.article('art-1', null)).toEqual(['article', 'art-1'])
      expect(queryKeys.article('art-1', undefined)).toEqual(['article', 'art-1'])
    })
    it('article returns key with id and userId when userId is present', () => {
      expect(queryKeys.article('art-1', 'user-1')).toEqual(['article', 'art-1', 'user-1'])
    })
    it('trendingArticlesSnapshot returns key with period and optional userId', () => {
      expect(queryKeys.trendingArticlesSnapshot('7d')).toEqual(['trending-articles-snapshot', '7d', undefined])
      expect(queryKeys.trendingArticlesSnapshot('7d', 'u1')).toEqual(['trending-articles-snapshot', '7d', 'u1'])
    })
    it('trendingAuthorsSnapshot returns key with period', () => {
      expect(queryKeys.trendingAuthorsSnapshot('30d')).toEqual(['trending-authors-snapshot', '30d'])
    })
    it('trendingArticlesSnapshotPrefix and trendingAuthorsSnapshotPrefix return prefix keys', () => {
      expect(queryKeys.trendingArticlesSnapshotPrefix()).toEqual(['trending-articles-snapshot'])
      expect(queryKeys.trendingAuthorsSnapshotPrefix()).toEqual(['trending-authors-snapshot'])
    })
  })
})
