import { describe, it, expect } from 'vitest'
import { toSearchParams } from './filters'

describe('toSearchParams', () => {
  it('expands calendar dates to cover the whole local day', () => {
    const params = toSearchParams({ name: 'rock', from: '2027-03-01', to: '2027-03-02' })

    expect(params.name).toBe('rock')
    expect(params.from).toBe(new Date(2027, 2, 1, 0, 0, 0, 0).toISOString())
    expect(params.to).toBe(new Date(2027, 2, 2, 23, 59, 59, 999).toISOString())
  })

  it('leaves empty dates out', () => {
    expect(toSearchParams({ from: '', to: '' })).toEqual({ from: '', to: '' })
  })
})
