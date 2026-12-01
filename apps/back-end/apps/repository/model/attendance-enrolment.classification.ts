import { type FieldClassification } from '@utility/history/record'
import { type AttendanceEnrolment } from './attendance-enrolment'

/**
 * Sensitivity of `AttendanceEnrolment` fields for the change log. Enrolments are internal.
 */
export const AttendanceEnrolmentClassification: FieldClassification<AttendanceEnrolment> =
  {
    default: 'internal',
  }
