import { type CsvTable } from '@utility/validation/csv'
import { type HrImportError } from '@repository/model/hr-import'
import { type ClockDirection } from '@repository/model/clock-event'
import { InvalidRequestError } from '../workforce.error'
import {
  BATCH_LIMITS,
  normalizeDeviceCode,
  normalizeUserNumber,
  parseDirection,
  parseInstant,
} from './attendance-rules'

/**
 * One valid row of a clock event file.
 *
 * @property userNumber - The number on the clock, cleaned.
 * @property at - The instant of the event.
 * @property direction - In, out or unknown.
 */
export interface ParsedClockRow {
  userNumber: string
  at: Date
  direction: ClockDirection
}

/**
 * What reading a clock event file found.
 *
 * @property rows - Data rows in the file.
 * @property events - The valid rows.
 * @property errors - Every row error found, as a position and a code (never a cell value).
 * @property invalidRows - Number of rows with at least one error.
 */
export interface ParsedClockFile {
  rows: number
  events: ParsedClockRow[]
  errors: HrImportError[]
  invalidRows: number
}

/**
 * The columns a clock event file can have; `user_number` and `at` are required.
 */
const COLUMNS = ['user_number', 'at', 'direction', 'device_code'] as const

/**
 * @returns The rejection for a file whose header is not the expected one.
 */
function invalidHeader(): InvalidRequestError {
  return new InvalidRequestError(
    'invalid_header',
    'The header must have user_number and at, may have direction and device_code, and nothing else.',
  )
}

/**
 * Checks the header of a clock event file and finds its columns (plan 10 AT4).
 *
 * @param header - The cells of the first row.
 * @returns The index of each column, `-1` for a column the file does not have.
 * @throws InvalidRequestError `invalid_header` when a column is unknown or repeated, or
 * `user_number` or `at` is missing.
 */
function readHeader(header: string[]): Record<(typeof COLUMNS)[number], number> {
  const lower = header.map((cell) => cell.toLowerCase())
  if (
    new Set(lower).size !== lower.length ||
    lower.some((cell) => !(COLUMNS as readonly string[]).includes(cell)) ||
    !lower.includes('user_number') ||
    !lower.includes('at')
  ) {
    throw invalidHeader()
  }
  return {
    user_number: lower.indexOf('user_number'),
    at: lower.indexOf('at'),
    direction: lower.indexOf('direction'),
    device_code: lower.indexOf('device_code'),
  }
}

/**
 * Reads the rows of a clock event file. Every row is checked and every problem is reported by row
 * number and column with a code, never with the cell text. Row numbers count the header as row 1,
 * so the first data row is row 2. A user number with no enrolment is not an error: the event is
 * stored unmatched. Old events are accepted, because a file is how a gap is back-filled; an event
 * ahead of the platform clock is not.
 *
 * @param table - The file as a header and rows.
 * @param options - The device codes that may be named and the time of the check.
 * @param options.activeDeviceCodes - Codes of the active devices of the facility.
 * @param options.now - The time of the check.
 * @returns The valid rows and the errors.
 * @throws InvalidRequestError `invalid_header` or `no_rows`.
 */
export function parseClockFile(
  table: CsvTable,
  options: { activeDeviceCodes: ReadonlySet<string>; now: Date },
): ParsedClockFile {
  const columns = readHeader(table.header)
  if (table.rows.length === 0) {
    throw new InvalidRequestError('no_rows', 'The file has no event rows.')
  }
  const latest = options.now.getTime() + BATCH_LIMITS.maxFutureMinutes * 60_000
  const events: ParsedClockRow[] = []
  const errors: HrImportError[] = []
  const seen = new Set<string>()
  let invalidRows = 0
  table.rows.forEach((cells, position) => {
    const row = position + 2
    const found: HrImportError[] = []
    const userNumber = normalizeUserNumber(cells[columns.user_number] ?? '')
    if (userNumber === null) {
      found.push({ row, column: 'user_number', code: 'invalid_user_number' })
    }
    const at = parseInstant(cells[columns.at] ?? '')
    if (at === null) {
      found.push({ row, column: 'at', code: 'invalid_at' })
    } else if (at.getTime() > latest) {
      found.push({ row, column: 'at', code: 'event_in_future' })
    }
    const direction = parseDirection(
      columns.direction < 0 ? undefined : cells[columns.direction],
    )
    if (direction === null) {
      found.push({ row, column: 'direction', code: 'invalid_direction' })
    }
    const deviceCell = columns.device_code < 0 ? '' : (cells[columns.device_code] ?? '')
    if (deviceCell !== '') {
      const code = normalizeDeviceCode(deviceCell)
      if (code === null) {
        found.push({ row, column: 'device_code', code: 'invalid_device_code' })
      } else if (!options.activeDeviceCodes.has(code)) {
        found.push({ row, column: 'device_code', code: 'device_unknown' })
      }
    }
    if (found.length === 0 && userNumber !== null && at !== null && direction !== null) {
      const key = `${userNumber}\u0000${at.getTime()}\u0000${direction}`
      if (seen.has(key)) {
        found.push({ row, column: null, code: 'duplicate_row' })
      } else {
        seen.add(key)
        events.push({ userNumber, at, direction })
      }
    }
    if (found.length > 0) {
      invalidRows += 1
      errors.push(...found)
    }
  })
  return { rows: table.rows.length, events, errors, invalidRows }
}
