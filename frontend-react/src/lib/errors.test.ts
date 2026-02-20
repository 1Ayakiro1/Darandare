import { describe, it, expect } from 'vitest'
import { getHttpStatus, RateLimitError } from './errors'

describe('getHttpStatus', () => {
  it('returns undefined for null', () => {
    expect(getHttpStatus(null)).toBeUndefined()
  })

  it('returns undefined for undefined', () => {
    expect(getHttpStatus(undefined)).toBeUndefined()
  })

  it('returns undefined for non-object', () => {
    expect(getHttpStatus('error')).toBeUndefined()
    expect(getHttpStatus(42)).toBeUndefined()
  })

  it('returns response.status when present', () => {
    expect(getHttpStatus({ response: { status: 404 } })).toBe(404)
  })

  it('returns error.status when response.status absent', () => {
    expect(getHttpStatus({ status: 500 })).toBe(500)
  })

  it('prefers response.status over status', () => {
    expect(getHttpStatus({ response: { status: 400 }, status: 500 })).toBe(400)
  })

  it('returns undefined when neither response.status nor status present', () => {
    expect(getHttpStatus({})).toBeUndefined()
    expect(getHttpStatus({ response: {} })).toBeUndefined()
  })
})

describe('RateLimitError', () => {
  it('has name RateLimitError', () => {
    const err = new RateLimitError(5, 'mutation')
    expect(err.name).toBe('RateLimitError')
  })

  it('message includes wait time when waitTime > 0', () => {
    const err = new RateLimitError(5, 'mutation')
    expect(err.message).toContain('5 seconds')
  })

  it('message uses singular "second" when waitTime === 1', () => {
    const err = new RateLimitError(1, 'query')
    expect(err.message).toContain('1 second')
  })

  it('message for waitTime 0 does not include seconds', () => {
    const err = new RateLimitError(0, 'login')
    expect(err.message).toContain('wait a moment')
  })

  it('exposes waitTime, type, and default source', () => {
    const err = new RateLimitError(3, 'upload')
    expect(err.waitTime).toBe(3)
    expect(err.type).toBe('upload')
    expect(err.source).toBe('client')
  })

  it('accepts optional source', () => {
    const err = new RateLimitError(1, 'query', 'server')
    expect(err.source).toBe('server')
  })

  it('is instanceof RateLimitError', () => {
    const err = new RateLimitError(0, 'mutation')
    expect(err).toBeInstanceOf(RateLimitError)
    expect(err).toBeInstanceOf(Error)
  })
})
