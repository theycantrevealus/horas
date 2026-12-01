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
