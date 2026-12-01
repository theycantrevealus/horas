import { parseClockFile } from './attendance-import'

describe('parseClockFile', () => {
  const now = new Date('2026-12-01T01:00:00Z')
  const options = { activeDeviceCodes: new Set(['LOBI-1']), now }
  const header = ['user_number', 'at', 'direction', 'device_code']

  /**
   * Reads a table with the full header.
   *
   * @param rows - The data rows.
   * @param head - The header, when it differs.
   * @returns What the parser found.
   */
  function parse(rows: string[][], head: string[] = header) {
    return parseClockFile({ header: head, rows }, options)
  }

  it('reads valid rows, cleaning the user number and the direction', () => {
    const result = parse([
      [' 1001 ', '2026-11-30T00:55:00Z', 'IN', 'lobi-1'],
      ['1001', '2026-11-30T08:05:00+07:00', '', ''],
    ])

    expect(result).toMatchObject({ rows: 2, invalidRows: 0, errors: [] })
    expect(result.events).toEqual([
      { userNumber: '1001', at: new Date('2026-11-30T00:55:00Z'), direction: 'in' },
      { userNumber: '1001', at: new Date('2026-11-30T01:05:00Z'), direction: 'unknown' },
    ])
  })

  it('accepts a file with only the two required columns and any case in the header', () => {
    const result = parse([['7', '2026-01-02T03:04:05Z']], ['User_Number', 'AT'])
    expect(result.events).toHaveLength(1)
  })

  it.each([
    [['user_number']],
    [['at']],
    [['user_number', 'at', 'photo']],
    [['user_number', 'at', 'AT']],
    [['user_number', 'at', 'location']],
    [[]],
  ])('refuses the header %j (422 invalid_header)', (head) => {
    expect(() => parse([['1', '2026-01-01T00:00:00Z']], head)).toThrowError(
      expect.objectContaining({ code: 'invalid_header' }),
    )
  })

  it('refuses a file with no rows (422 no_rows)', () => {
    expect(() => parse([])).toThrowError(expect.objectContaining({ code: 'no_rows' }))
  })

  it('reports every problem by row and column with a code, the header being row 1', () => {
    const result = parse([
      ['', '2026-11-30T00:55:00Z', 'in', ''],
      ['1', 'yesterday', 'in', ''],
      ['1', '2026-12-01T01:06:00Z', 'in', ''],
      ['1', '2026-11-30T00:55:00Z', 'sideways', ''],
      ['1', '2026-11-30T00:55:00Z', 'in', 'bad code'],
      ['1', '2026-11-30T00:55:00Z', 'in', 'NOPE'],
      ['1', '2026-11-30T00:56:00Z', 'in', ''],
      ['1', '2026-11-30T00:56:00Z', 'IN', ''],
    ])

    expect(result.errors).toEqual([
      { row: 2, column: 'user_number', code: 'invalid_user_number' },
      { row: 3, column: 'at', code: 'invalid_at' },
      { row: 4, column: 'at', code: 'event_in_future' },
      { row: 5, column: 'direction', code: 'invalid_direction' },
      { row: 6, column: 'device_code', code: 'invalid_device_code' },
      { row: 7, column: 'device_code', code: 'device_unknown' },
      { row: 9, column: null, code: 'duplicate_row' },
    ])
    expect(result.invalidRows).toBe(7)
    expect(result.events).toHaveLength(1)
    expect(JSON.stringify(result.errors)).not.toContain('NOPE')
  })

  it('keeps an old event: a file back-fills a gap', () => {
    expect(parse([['1', '2020-01-01T00:00:00Z', '', '']]).errors).toEqual([])
  })
})
