import { describe, it, expect } from 'vitest'
import { xpForLevel, calculateLevelInfo, isoToday } from './gamification'

describe('xpForLevel', () => {
  it('level 1 requires 100 XP', () => {
    expect(xpForLevel(1)).toBe(100)
  })

  it('level 2 requires 175 XP', () => {
    expect(xpForLevel(2)).toBe(100 + 75)
  })

  it('level 5 requires 100 + 4*75', () => {
    expect(xpForLevel(5)).toBe(100 + 4 * 75)
  })
})

describe('calculateLevelInfo', () => {
  it('0 XP gives level 1 and correct fields', () => {
    const info = calculateLevelInfo(0)
    expect(info.level).toBe(1)
    expect(info.xpIntoLevel).toBe(0)
    expect(info.xpForLevel).toBe(100)
    expect(info.nextLevelTotal).toBe(100)
  })

  it('50 XP still level 1', () => {
    const info = calculateLevelInfo(50)
    expect(info.level).toBe(1)
    expect(info.xpIntoLevel).toBe(50)
    expect(info.xpForLevel).toBe(100)
    expect(info.nextLevelTotal).toBe(100)
  })

  it('100 XP reaches level 2', () => {
    const info = calculateLevelInfo(100)
    expect(info.level).toBe(2)
    expect(info.xpIntoLevel).toBe(0)
    expect(info.xpForLevel).toBe(175)
    expect(info.nextLevelTotal).toBe(275)
  })

  it('274 XP is level 2 with 174 into level', () => {
    const info = calculateLevelInfo(274)
    expect(info.level).toBe(2)
    expect(info.xpIntoLevel).toBe(174)
    expect(info.xpForLevel).toBe(175)
    expect(info.nextLevelTotal).toBe(275)
  })
})

describe('isoToday', () => {
  it('returns YYYY-MM-DD format', () => {
    const result = isoToday()
    expect(/^\d{4}-\d{2}-\d{2}$/.test(result)).toBe(true)
  })

  it('matches Date slice', () => {
    const expected = new Date().toISOString().slice(0, 10)
    expect(isoToday()).toBe(expected)
  })
})
