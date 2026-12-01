import { type AttendanceDeviceKind } from '@repository/model/attendance-device'

/**
 * Format of a device code after trimming and upper-casing: 1 to 32 letters, digits or hyphens
 * (plan 10 AT1).
 */
const DEVICE_CODE_PATTERN = /^[A-Z0-9-]{1,32}$/

/**
 * Characters that never belong in a user number: control characters, such as a tab or a newline.
 */
const CONTROL_CHARACTERS = /\p{Cc}/u

/**
 * The kinds of clock a facility can have.
 */
export const DEVICE_KINDS: readonly AttendanceDeviceKind[] = [
  'fingerprint',
  'face',
  'card',
  'other',
]

/**
 * Limits of the name of a device and of a user number.
 */
export const ATTENDANCE_LIMITS = {
  nameItems: 10,
  nameLength: 200,
  userNumberLength: 32,
} as const

/**
 * Cleans a device code: trimmed and upper case.
 *
 * @param raw - Code as sent.
 * @returns The cleaned code, or `null` when it does not fit the shape.
 */
export function normalizeDeviceCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase()
  return DEVICE_CODE_PATTERN.test(cleaned) ? cleaned : null
}

/**
 * Cleans a user number, the number a clock knows an employee by: trimmed, 1 to 32 characters and
 * no control characters.
 *
 * @param raw - User number as sent.
 * @returns The cleaned number, or `null` when it does not fit the shape.
 */
export function normalizeUserNumber(raw: string): string | null {
  const cleaned = raw.trim()
  if (
    cleaned.length < 1 ||
    cleaned.length > ATTENDANCE_LIMITS.userNumberLength ||
    CONTROL_CHARACTERS.test(cleaned)
  ) {
    return null
  }
  return cleaned
}

/**
 * Whether a value is one of the kinds of clock.
 *
 * @param value - Value to check.
 * @returns `true` for a known kind.
 */
export function isDeviceKind(value: unknown): value is AttendanceDeviceKind {
  return DEVICE_KINDS.includes(value as AttendanceDeviceKind)
}

/**
 * Limits of a batch of clock events from a device (plan 10 AT3).
 *
 * @property maxBatch - Most events in one batch.
 * @property maxAgeDays - Oldest an event may be when it arrives, in days.
 * @property maxFutureMinutes - Furthest ahead of the platform clock an event may be, in minutes.
 * @property deviceEventIdLength - Longest device event identifier.
 */
export const BATCH_LIMITS = {
  maxBatch: 500,
  maxAgeDays: 31,
  maxFutureMinutes: 5,
  deviceEventIdLength: 64,
} as const

/**
 * An ISO 8601 instant with a time zone: `2026-12-01T07:02:00Z` or `2026-12-01T14:02:00+07:00`.
 */
const INSTANT_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/

/**
 * Reads an ISO 8601 instant that names its time zone.
 *
 * @param raw - Text as sent.
 * @returns The instant, or `null` when the text is not a real instant with a zone.
 */
export function parseInstant(raw: unknown): Date | null {
  if (typeof raw !== 'string' || !INSTANT_PATTERN.test(raw)) {
    return null
  }
  const value = new Date(raw)
  return Number.isNaN(value.getTime()) ? null : value
}

/**
 * Cleans the identifier a device gave an event: trimmed, 1 to 64 characters, no control characters.
 *
 * @param raw - Identifier as sent.
 * @returns The cleaned identifier, or `null` when it does not fit the shape.
 */
export function normalizeDeviceEventId(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null
  }
  const cleaned = raw.trim()
  if (
    cleaned.length < 1 ||
    cleaned.length > BATCH_LIMITS.deviceEventIdLength ||
    CONTROL_CHARACTERS.test(cleaned)
  ) {
    return null
  }
  return cleaned
}

/**
 * Reads the direction of a clock event; a missing one is `unknown`.
 *
 * @param raw - Direction as sent.
 * @returns `in`, `out` or `unknown`, or `null` when the value is something else.
 */
export function parseDirection(raw: unknown): 'in' | 'out' | 'unknown' | null {
  if (raw === undefined || raw === null || raw === '') {
    return 'unknown'
  }
  if (typeof raw !== 'string') {
    return null
  }
  const value = raw.trim().toLowerCase()
  return value === 'in' || value === 'out' || value === 'unknown' ? value : null
}
