import { describe, it, expect } from 'vitest'
import { getErrorMessage } from './getErrorMessage'

const t = (key: string) => (key === 'common.error' ? 'Error' : key)

describe('getErrorMessage', () => {
  it('returns t("common.error") for null', () => {
    expect(getErrorMessage(null, t)).toBe('Error')
  })

  it('returns t("common.error") for undefined', () => {
    expect(getErrorMessage(undefined, t)).toBe('Error')
  })

  it('returns String(error) for non-object (string)', () => {
    expect(getErrorMessage('something wrong', t)).toBe('something wrong')
  })

  it('returns String(error) for non-object (number)', () => {
    expect(getErrorMessage(42, t)).toBe('42')
  })

  it('returns response.data.error.message when present and non-empty', () => {
    const error = {
      response: {
        data: { error: { message: ' Server validation failed ' } },
        status: 400,
      },
    }
    expect(getErrorMessage(error, t)).toBe('Server validation failed')
  })

  it('returns error.message when present and response message absent', () => {
    const error = { message: ' Network error ' }
    expect(getErrorMessage(error, t)).toBe('Network error')
  })

  it('prefers response.data.error.message over error.message', () => {
    const error = {
      message: 'generic',
      response: { data: { error: { message: 'from API' } } },
    }
    expect(getErrorMessage(error, t)).toBe('from API')
  })

  it('returns t("common.error") when message and fromResponse are empty or missing', () => {
    expect(getErrorMessage({}, t)).toBe('Error')
    expect(getErrorMessage({ message: '' }, t)).toBe('Error')
    expect(getErrorMessage({ message: '   ' }, t)).toBe('Error')
    expect(getErrorMessage({ response: {} }, t)).toBe('Error')
    expect(getErrorMessage({ response: { data: {} } }, t)).toBe('Error')
  })
})
