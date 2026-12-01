import { type FieldClassification } from '@utility/history/record'
import { type ClockEvent } from './clock-event'

/**
 * Sensitivity of `ClockEvent` fields. Clock events are not recorded in the change history (high
 * volume, append-only); the classification exists so the field classes are stated in one place.
 */
export const ClockEventClassification: FieldClassification<ClockEvent> = {
  default: 'internal',
}
