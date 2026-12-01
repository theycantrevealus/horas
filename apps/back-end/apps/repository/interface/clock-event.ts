import { type Repository } from '@utility/database/interface'
import { type NewEntity } from '@utility/database/interface'
import { type ClockEvent } from '@repository/model/clock-event'

/**
 * Result of storing a batch of clock events.
 *
 * @property stored - The events that were new, in the order given.
 * @property duplicates - How many device events were already stored (`HR-ATT-002`).
 */
export interface AppendResult {
  stored: ClockEvent[]
  duplicates: number
}

/**
 * Filters and paging of the unmatched events.
 *
 * @property facilityId - Only events of this facility.
 * @property limit - Page size; the repository default applies when omitted.
 * @property offset - Records to skip.
 */
export interface UnmatchedEventQuery {
  facilityId?: string
  limit?: number
  offset?: number
}

/**
 * Clock event data access. Inject it with `REPOSITORY_CLOCK_EVENT`. Events are append-only: they
 * are never updated or deleted, except that `assignEmployee` sets the employee of an unmatched
 * event. They are not recorded in the change history.
 */
export interface ClockEventRepository extends Repository<ClockEvent> {
  /**
   * Stores events, leaving out device events that are already stored (same device and device
   * event identifier) and repeats inside the batch.
   *
   * @param events - The events to store.
   * @returns The events that were new and the number of duplicates.
   * @throws RepositoryConflictError when another request stored the same device event meanwhile;
   * the caller sends the batch again and the duplicates are then counted.
   */
  appendMany(events: NewEntity<ClockEvent>[]): Promise<AppendResult>

  /**
   * Finds the events of an employee in a time window, oldest first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param from - Start of the window, included.
   * @param to - End of the window, excluded.
   * @returns The events, possibly none.
   */
  findByEmployeeBetween(
    tenantId: string,
    employeeId: string,
    from: Date,
    to: Date,
  ): Promise<ClockEvent[]>

  /**
   * Finds events with no employee, oldest received first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The unmatched events, possibly none.
   */
  findUnmatched(
    tenantId: string,
    query?: UnmatchedEventQuery,
  ): Promise<ClockEvent[]>

  /**
   * Sets the employee of an unmatched event (HR resolves it).
   *
   * @param id - Event identifier.
   * @param employeeId - The employee.
   * @returns The event after the change.
   * @throws RepositoryNotFoundError when the event is missing.
   * @throws RepositoryConflictError when the event already has an employee.
   */
  assignEmployee(id: string, employeeId: string): Promise<ClockEvent>
}
