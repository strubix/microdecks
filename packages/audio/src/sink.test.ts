import { describe, expect, test } from 'bun:test'

import { describeSinkError } from './sink'

describe('describeSinkError', () => {
  test('maps NotFoundError to a readable message', () => {
    expect(describeSinkError(new DOMException('raw', 'NotFoundError'))).toBe('Device not found')
  })

  test('uses the error message, or its name when empty', () => {
    expect(describeSinkError(new Error('boom'))).toBe('boom')
    expect(describeSinkError(new DOMException('', 'AbortError'))).toBe('AbortError')
  })

  test('stringifies non errors', () => {
    expect(describeSinkError('nope')).toBe('nope')
  })
})
