import { type FieldClassification } from '@utility/history/record'
import { type AttendanceDevice } from './attendance-device'

/**
 * Sensitivity of `AttendanceDevice` fields for the change log. Devices are internal.
 */
export const AttendanceDeviceClassification: FieldClassification<AttendanceDevice> =
  {
    default: 'internal',
    arrayKeys: {
      name: ['locale'],
    },
  }
