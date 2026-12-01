import {
  RepositoryConflictError,
  RepositoryError,
  RepositoryNotFoundError,
  RepositoryValidationError,
} from '@utility/database/error'
import { type FieldCipher, mask } from '@utility/encryption/field-cipher'
import {
  type EntityChanges,
  type NewEntity,
  type Page,
  type UpdateOptions,
} from '@utility/database/interface'
import { InMemoryRepository } from '@utility/testing/in-memory-repository'
import { type CodeConceptRepository } from '@repository/interface/code-concept'
import { type FacilityRepository } from '@repository/interface/facility'
import {
  type CommitteeMembershipRepository,
  type FacilityMembershipQuery,
} from '@repository/interface/committee-membership'
import {
  type CpdRecordQuery,
  type CpdRecordRepository,
} from '@repository/interface/cpd-record'
import { type CpdSummaryRepository } from '@repository/interface/cpd-summary'
import {
  type ApplicationQuery,
  type CredentialApplicationRepository,
} from '@repository/interface/credential-application'
import {
  type AppointmentPaging,
  type AppointmentQuery,
  type ClinicalAppointmentRepository,
} from '@repository/interface/clinical-appointment'
import { type CredentialAssessmentRepository } from '@repository/interface/credential-assessment'
import {
  type GrantQuery,
  type PrivilegeGrantRepository,
} from '@repository/interface/privilege-grant'
import { type EmploymentContractRepository } from '@repository/interface/employment-contract'
import {
  type LicenseQuery,
  type ProfessionalLicenseRepository,
} from '@repository/interface/professional-license'
import {
  type PositionAssignmentRepository,
  type UnitAssignmentQuery,
} from '@repository/interface/position-assignment'
import {
  type EmployeePageOptions,
  type EmployeeRepository,
} from '@repository/interface/employee'
import {
  type HrParameterPageOptions,
  type HrParameterRepository,
} from '@repository/interface/hr-parameter'
import {
  type EmployeePrivateProfileRepository,
  type ProfileFields,
  type RevealedIdentifier,
} from '@repository/interface/employee-private-profile'
import { type PositionRepository } from '@repository/interface/position'
import {
  type PrivilegeCatalogRepository,
  type PrivilegeQuery,
} from '@repository/interface/privilege-catalog'
import {
  type HrImportQuery,
  type HrImportRepository,
} from '@repository/interface/hr-import'
import {
  type AssignmentQuery,
  type RosterAssignmentRepository,
} from '@repository/interface/roster-assignment'
import {
  type MovedToQuery,
  type PracticeScheduleExceptionRepository,
} from '@repository/interface/practice-schedule-exception'
import {
  type PracticeScheduleOnDateQuery,
  type PracticeScheduleQuery,
  type PracticeScheduleRepository,
} from '@repository/interface/practice-schedule'
import {
  type ShiftSwapRequestRepository,
  type SwapQuery,
} from '@repository/interface/shift-swap-request'
import {
  type RosterQuery,
  type RosterRepository,
} from '@repository/interface/roster'
import {
  type CoverageQuery,
  type CoverageRequirementRepository,
} from '@repository/interface/coverage-requirement'
import {
  type LeaveLedgerQuery,
  type LeaveLedgerRepository,
} from '@repository/interface/leave-ledger'
import {
  type LeaveRequestQuery,
  type LeaveRequestRepository,
  type WaitingFor,
} from '@repository/interface/leave-request'
import { type LeaveRequestDetailRepository } from '@repository/interface/leave-request-detail'
import {
  type SeparationQuery,
  type SeparationRepository,
} from '@repository/interface/separation'
import { type SeparationDetailRepository } from '@repository/interface/separation-detail'
import {
  type LeavePolicyQuery,
  type LeavePolicyRepository,
} from '@repository/interface/leave-policy'
import {
  type HolidayCalendarQuery,
  type HolidayCalendarRepository,
} from '@repository/interface/holiday-calendar'
import {
  type ShiftDefinitionRepository,
  type ShiftQuery,
} from '@repository/interface/shift-definition'
import { type OrganizationUnitRepository } from '@repository/interface/organization-unit'
import { type OrganizationRepository } from '@repository/interface/organization'
import { type CodeConcept } from '@repository/model/code-concept'
import { type CommitteeMembership } from '@repository/model/committee-membership'
import { type CpdRecord } from '@repository/model/cpd-record'
import { type CredentialApplication } from '@repository/model/credential-application'
import { type ClinicalAppointment } from '@repository/model/clinical-appointment'
import { type CredentialAssessment } from '@repository/model/credential-assessment'
import { type PrivilegeGrant } from '@repository/model/privilege-grant'
import { type CoverageRequirement } from '@repository/model/coverage-requirement'
import { type Coding } from '@repository/model/common/coding'
import { type LeaveLedgerEntry } from '@repository/model/leave-ledger-entry'
import {
  type LeaveRequest,
  type LeaveRequestStatus,
} from '@repository/model/leave-request'
import { type LeaveRequestDetail } from '@repository/model/leave-request-detail'
import { type Separation } from '@repository/model/separation'
import { type SeparationDetail } from '@repository/model/separation-detail'
import { type LeavePolicy } from '@repository/model/leave-policy'
import { type Roster } from '@repository/model/roster'
import { type RosterAssignment } from '@repository/model/roster-assignment'
import { type PracticeSchedule } from '@repository/model/practice-schedule'
import { type PracticeScheduleException } from '@repository/model/practice-schedule-exception'
import { type ShiftSwapRequest } from '@repository/model/shift-swap-request'
import {
  type HolidayCalendar,
  type HolidayEntry,
} from '@repository/model/holiday-calendar'
import { type HrImport } from '@repository/model/hr-import'
import { type ShiftDefinition } from '@repository/model/shift-definition'
import { type AttendanceDevice } from '@repository/model/attendance-device'
import { type ClockEvent } from '@repository/model/clock-event'
import {
  type AppendResult,
  type ClockEventRepository,
  type UnmatchedEventQuery,
} from '@repository/interface/clock-event'
import { type AttendanceEnrolment } from '@repository/model/attendance-enrolment'
import {
  type AttendanceDeviceQuery,
  type AttendanceDeviceRepository,
} from '@repository/interface/attendance-device'
import {
  type AttendanceEnrolmentQuery,
  type AttendanceEnrolmentRepository,
} from '@repository/interface/attendance-enrolment'
import { type CpdSummary } from '@repository/model/cpd-summary'
import { type BankAccountInput } from '@repository/model/common/bank-account'
import { type PersonIdentifierInput } from '@repository/model/common/person-identifier'
import { type Employee } from '@repository/model/employee'
import { type EmploymentContract } from '@repository/model/employment-contract'
import { type EmployeePrivateProfile } from '@repository/model/employee-private-profile'
import { type Facility } from '@repository/model/facility'
import {
  type HrParameter,
  type HrParameterScope,
} from '@repository/model/hr-parameter'
import { type Organization } from '@repository/model/organization'
import { type OrganizationUnit } from '@repository/model/organization-unit'
import { type Position } from '@repository/model/position'
import { type PrivilegeCatalogItem } from '@repository/model/privilege-catalog-item'
import { type ProfessionalLicense } from '@repository/model/professional-license'
import { type PositionAssignment } from '@repository/model/position-assignment'

/**
 * In-memory organization repository for tests. Follows the Mongo unique index on tenant and code.
 */
export class InMemoryOrganizations
  extends InMemoryRepository<Organization>
  implements OrganizationRepository
{
  /**
   * Creates an organization, refusing a second one with the same tenant and code.
   *
   * @param entity - Organization data.
   * @param id - Optional identifier.
   * @returns The stored organization.
   */
  override async create(
    entity: NewEntity<Organization>,
    id?: string,
  ): Promise<Organization> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id && item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate code', {
        operation: 'OrganizationRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds an organization by tenant and code.
   *
   * @param tenantId - Tenant to search in.
   * @param code - Organization code.
   * @returns The organization, or `null`.
   */
  async findByCode(
    tenantId: string,
    code: string,
  ): Promise<Organization | null> {
    const found = [...this.items.values()].find(
      (item) => item.tenant_id === tenantId && item.code === code,
    )
    return found ? structuredClone(found) : null
  }
}

/**
 * In-memory facility repository for tests. Follows the Mongo unique index on tenant and code.
 */
export class InMemoryFacilities
  extends InMemoryRepository<Facility>
  implements FacilityRepository
{
  /**
   * Creates a facility, refusing a second one with the same tenant and code.
   *
   * @param entity - Facility data.
   * @param id - Optional identifier.
   * @returns The stored facility.
   */
  override async create(
    entity: NewEntity<Facility>,
    id?: string,
  ): Promise<Facility> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id && item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate code', {
        operation: 'FacilityRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds a facility by tenant and code.
   *
   * @param tenantId - Tenant to search in.
   * @param code - Facility code.
   * @returns The facility, or `null`.
   */
  async findByCode(tenantId: string, code: string): Promise<Facility | null> {
    const found = [...this.items.values()].find(
      (item) => item.tenant_id === tenantId && item.code === code,
    )
    return found ? structuredClone(found) : null
  }

  /**
   * Finds the facilities of a tenant that use a holiday calendar code, ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param calendarCode - A holiday calendar code.
   * @param limit - Largest number of records.
   * @returns The facilities.
   */
  async findByCalendarCode(
    tenantId: string,
    calendarCode: string,
    limit: number,
  ): Promise<Facility[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.holiday_calendar_codes.includes(calendarCode) &&
        !item.deleted_at,
    )
      .sort((left, right) => left.code.localeCompare(right.code))
      .slice(0, limit)
  }

  /**
   * Finds the active facilities of an organization.
   *
   * @param tenantId - Tenant to search in.
   * @param organizationId - Organization that runs the facilities.
   * @returns The active, not soft-deleted facilities.
   */
  async findActiveByOrganization(
    tenantId: string,
    organizationId: string,
  ): Promise<Facility[]> {
    return [...this.items.values()]
      .filter(
        (item) =>
          item.tenant_id === tenantId &&
          item.organization_id === organizationId &&
          item.status === 'active' &&
          !item.deleted_at,
      )
      .map((item) => structuredClone(item))
  }
}

/**
 * In-memory code concept repository for tests. Follows the Mongo unique index on tenant, system
 * and code; a concept without a tenant is platform-wide.
 */
export class InMemoryCodeConcepts
  extends InMemoryRepository<CodeConcept>
  implements CodeConceptRepository
{
  /**
   * Creates a concept, refusing a second one with the same tenant, system and code.
   *
   * @param entity - Concept data; without `tenant_id` it is platform-wide.
   * @param id - Optional identifier.
   * @returns The stored concept.
   */
  override async create(
    entity: NewEntity<CodeConcept>,
    id?: string,
  ): Promise<CodeConcept> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.system === entity.system &&
        item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate concept', {
        operation: 'CodeConceptRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds the concept a tenant sees for a code: its own, otherwise the platform-wide one.
   *
   * @param tenantId - Tenant that asks.
   * @param system - Code system.
   * @param code - Code inside the system.
   * @returns The concept, or `null`.
   */
  async findByCode(
    tenantId: string,
    system: string,
    code: string,
  ): Promise<CodeConcept | null> {
    return (
      (await this.findOwn(tenantId, system, code)) ??
      this.pick(
        (item) =>
          item.tenant_id === undefined &&
          item.system === system &&
          item.code === code,
      )
    )
  }

  /**
   * Finds the concept the tenant itself owns for a code.
   *
   * @param tenantId - Tenant that owns the concept.
   * @param system - Code system.
   * @param code - Code inside the system.
   * @returns The tenant's concept, or `null`.
   */
  async findOwn(
    tenantId: string,
    system: string,
    code: string,
  ): Promise<CodeConcept | null> {
    return this.pick(
      (item) =>
        item.tenant_id === tenantId &&
        item.system === system &&
        item.code === code,
    )
  }

  /**
   * Finds every concept of a system that a tenant can see, ordered by code.
   *
   * @param tenantId - Tenant that asks.
   * @param system - Code system.
   * @returns The tenant and platform concepts.
   */
  async findBySystem(tenantId: string, system: string): Promise<CodeConcept[]> {
    return [...this.items.values()]
      .filter(
        (item) =>
          !item.deleted_at &&
          item.system === system &&
          (item.tenant_id === tenantId || item.tenant_id === undefined),
      )
      .sort((left, right) => left.code.localeCompare(right.code))
      .map((item) => structuredClone(item))
  }

  /**
   * Returns the first stored concept that matches, hiding soft-deleted ones.
   *
   * @param match - Test for a concept.
   * @returns A copy of the concept, or `null`.
   */
  private pick(match: (item: CodeConcept) => boolean): CodeConcept | null {
    const found = [...this.items.values()].find(
      (item) => !item.deleted_at && match(item),
    )
    return found ? structuredClone(found) : null
  }
}

/**
 * In-memory organization unit repository for tests. Follows the Mongo unique index on tenant,
 * facility and code, and the rules of `moveSubtree`.
 */
export class InMemoryOrganizationUnits
  extends InMemoryRepository<OrganizationUnit>
  implements OrganizationUnitRepository
{
  /**
   * Creates a unit, refusing a second one with the same tenant, facility and code.
   *
   * @param entity - Unit data.
   * @param id - Optional identifier.
   * @returns The stored unit.
   */
  override async create(
    entity: NewEntity<OrganizationUnit>,
    id?: string,
  ): Promise<OrganizationUnit> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.facility_id === entity.facility_id &&
        item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate code', {
        operation: 'OrganizationUnitRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds a unit by tenant, facility and code.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - Facility of the unit.
   * @param code - Unit code.
   * @returns The unit, or `null`.
   */
  async findByCode(
    tenantId: string,
    facilityId: string,
    code: string,
  ): Promise<OrganizationUnit | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.code === code &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the direct children of a unit, ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param parentId - Parent unit.
   * @returns The children.
   */
  async findChildren(
    tenantId: string,
    parentId: string,
  ): Promise<OrganizationUnit[]> {
    return this.sorted(
      (item) => item.tenant_id === tenantId && item.parent_id === parentId,
    )
  }

  /**
   * Finds every unit below a unit, ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - Unit whose subtree is read.
   * @returns The descendants.
   */
  async findDescendants(
    tenantId: string,
    unitId: string,
  ): Promise<OrganizationUnit[]> {
    return this.sorted(
      (item) =>
        item.tenant_id === tenantId && item.ancestor_ids.includes(unitId),
    )
  }

  /**
   * Finds the units of a facility, ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - Facility of the units.
   * @param limit - Most units to return.
   * @returns The units.
   */
  async findByFacility(
    tenantId: string,
    facilityId: string,
    limit?: number,
  ): Promise<OrganizationUnit[]> {
    return this.sorted(
      (item) => item.tenant_id === tenantId && item.facility_id === facilityId,
      limit,
    )
  }

  /**
   * Finds the active units of a facility, ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - Facility of the units.
   * @param limit - Most units to return.
   * @returns The active units.
   */
  async findActiveByFacility(
    tenantId: string,
    facilityId: string,
    limit?: number,
  ): Promise<OrganizationUnit[]> {
    return this.sorted(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.status === 'active',
      limit,
    )
  }

  /**
   * Moves a unit with its subtree, with the same rules as the Mongo implementation. Every unit
   * is checked before any is written, so a rejected move changes nothing.
   *
   * @param id - Unit to move.
   * @param newParentId - New parent, or `null`.
   * @param options - Optional concurrency check.
   * @returns The moved unit.
   */
  async moveSubtree(
    id: string,
    newParentId: string | null,
    options?: UpdateOptions,
  ): Promise<OrganizationUnit> {
    const operation = 'OrganizationUnitRepository.moveSubtree'
    const unit = this.items.get(id)
    if (!unit || unit.deleted_at) {
      throw new Error(`not found: ${id}`)
    }
    const changed = () =>
      new RepositoryConflictError('the organization chart changed', {
        operation,
      })
    if (
      options?.expectedVersion !== undefined &&
      options.expectedVersion !== unit.version
    ) {
      throw changed()
    }
    let ancestors: string[] = []
    if (newParentId !== null) {
      const parent = this.items.get(newParentId)
      if (
        !parent ||
        parent.deleted_at ||
        parent.tenant_id !== unit.tenant_id ||
        parent.facility_id !== unit.facility_id ||
        parent.status !== 'active' ||
        parent.id === unit.id ||
        parent.ancestor_ids.includes(unit.id)
      ) {
        throw changed()
      }
      ancestors = [...parent.ancestor_ids, parent.id]
    }
    const now = new Date()
    const descendants = [...this.items.values()].filter(
      (item) =>
        item.tenant_id === unit.tenant_id &&
        !item.deleted_at &&
        item.ancestor_ids.includes(unit.id),
    )
    for (const descendant of descendants) {
      const position = descendant.ancestor_ids.indexOf(unit.id)
      this.items.set(descendant.id, {
        ...descendant,
        ancestor_ids: [
          ...ancestors,
          ...descendant.ancestor_ids.slice(position),
        ],
        version: descendant.version + 1,
        updated_at: now,
      })
    }
    const moved = {
      ...unit,
      parent_id: newParentId,
      ancestor_ids: ancestors,
      version: unit.version + 1,
      updated_at: now,
    }
    this.items.set(id, moved)
    return structuredClone(moved)
  }

  /**
   * Lists the matching, not soft-deleted units ordered by code.
   *
   * @param match - Test for a unit.
   * @param limit - Most units to return.
   * @returns Copies of the units.
   */
  private sorted(
    match: (item: OrganizationUnit) => boolean,
    limit?: number,
  ): OrganizationUnit[] {
    return this.filter((item) => !item.deleted_at && match(item))
      .sort((left, right) => left.code.localeCompare(right.code))
      .slice(0, limit)
  }
}

/**
 * In-memory position repository for tests. Follows the Mongo unique index on tenant, unit and
 * code, and the partial unique index of one active head position per unit.
 */
export class InMemoryPositions
  extends InMemoryRepository<Position>
  implements PositionRepository
{
  /**
   * Creates a position, refusing a second one with the same tenant, unit and code, or a second
   * active head position in a unit.
   *
   * @param entity - Position data.
   * @param id - Optional identifier.
   * @returns The stored position.
   */
  override async create(
    entity: NewEntity<Position>,
    id?: string,
  ): Promise<Position> {
    const items = [...this.items.values()]
    const duplicate = items.some(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.unit_id === entity.unit_id &&
        item.code === entity.code,
    )
    const secondHead =
      entity.is_head_of_unit &&
      entity.status === 'active' &&
      items.some(
        (item) =>
          item.tenant_id === entity.tenant_id &&
          item.unit_id === entity.unit_id &&
          item.is_head_of_unit &&
          item.status === 'active',
      )
    if (duplicate || secondHead) {
      throw new RepositoryConflictError('duplicate position', {
        operation: 'PositionRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds a position by tenant, unit and code.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - Unit of the position.
   * @param code - Position code.
   * @returns The position, or `null`.
   */
  async findByCode(
    tenantId: string,
    unitId: string,
    code: string,
  ): Promise<Position | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.code === code &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the active positions of a unit, ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - Unit of the positions.
   * @param limit - Most positions to return.
   * @returns The active positions.
   */
  async findActiveByUnit(
    tenantId: string,
    unitId: string,
    limit?: number,
  ): Promise<Position[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.status === 'active' &&
        !item.deleted_at,
    )
      .sort((left, right) => left.code.localeCompare(right.code))
      .slice(0, limit)
  }

  /**
   * Finds the active head position of a unit.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - Unit of the position.
   * @returns The head position, or `null`.
   */
  async findActiveHead(
    tenantId: string,
    unitId: string,
  ): Promise<Position | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.is_head_of_unit &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory HR parameter repository for tests. Follows the Mongo unique index on tenant, key,
 * scope and date, and is append-only like the Mongo implementation.
 */
export class InMemoryHrParameters
  extends InMemoryRepository<HrParameter>
  implements HrParameterRepository
{
  /**
   * Creates a value, refusing a second one for the same tenant, key, scope and date.
   *
   * @param entity - Parameter data.
   * @param id - Optional identifier.
   * @returns The stored value.
   */
  override async create(
    entity: NewEntity<HrParameter>,
    id?: string,
  ): Promise<HrParameter> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.key === entity.key &&
        item.scope.kind === entity.scope.kind &&
        item.scope.id === entity.scope.id &&
        item.effective_from === entity.effective_from,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate parameter', {
        operation: 'HrParameterRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Refuses every update: values are append-only.
   *
   * @throws Error always.
   */
  override async update(): Promise<HrParameter> {
    throw new Error('HrParameterRepository.update is not supported')
  }

  /**
   * Refuses every delete: values are append-only.
   *
   * @throws Error always.
   */
  override async delete(): Promise<void> {
    throw new Error('HrParameterRepository.delete is not supported')
  }

  /**
   * Refuses every soft delete: values are append-only.
   *
   * @throws Error always.
   */
  override async deleteSoft(): Promise<void> {
    throw new Error('HrParameterRepository.deleteSoft is not supported')
  }

  /**
   * Finds every value set for a key.
   *
   * @param tenantId - Tenant to search in.
   * @param key - Parameter key.
   * @returns The values.
   */
  async findByKey(tenantId: string, key: string): Promise<HrParameter[]> {
    return this.filter(
      (item) => item.tenant_id === tenantId && item.key === key,
    )
  }

  /**
   * Finds the value set for a key, scope and date.
   *
   * @param tenantId - Tenant to search in.
   * @param key - Parameter key.
   * @param scope - Level and identifier of the value.
   * @param effectiveFrom - First day the value applies.
   * @returns The value, or `null`.
   */
  async findOneAt(
    tenantId: string,
    key: string,
    scope: HrParameterScope,
    effectiveFrom: string,
  ): Promise<HrParameter | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.key === key &&
        item.scope.kind === scope.kind &&
        item.scope.id === scope.id &&
        item.effective_from === effectiveFrom,
    )
  }

  /**
   * Returns one page of values, ordered by key; with a key filter, newest date first.
   *
   * @param tenantId - Tenant to search in.
   * @param options - Filters and paging.
   * @returns The page.
   */
  async findPage(
    tenantId: string,
    options: HrParameterPageOptions,
  ): Promise<Page<HrParameter>> {
    const rows = this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        (options.key === undefined || item.key === options.key) &&
        (options.scopeKind === undefined ||
          item.scope.kind === options.scopeKind) &&
        (options.scopeId === undefined || item.scope.id === options.scopeId),
    ).sort(
      (left, right) =>
        (options.key === undefined ? left.key.localeCompare(right.key) : 0) ||
        right.effective_from.localeCompare(left.effective_from),
    )
    const limit = options.limit ?? 10
    const offset = options.offset ?? 0
    return {
      data: rows.slice(offset, offset + limit),
      totalRecords: rows.length,
      first: offset,
      rows: limit,
      totalPages: Math.ceil(rows.length / limit),
      currentPage: Math.floor(offset / limit) + 1,
    }
  }
}

/**
 * In-memory employee repository for tests. Follows the Mongo unique indexes on tenant and number
 * (soft-deleted employees count, so a number is never reused) and on tenant and practitioner id.
 */
export class InMemoryEmployees
  extends InMemoryRepository<Employee>
  implements EmployeeRepository
{
  /**
   * Creates an employee, refusing a second one with the same tenant and number, or one that
   * repeats a practitioner identifier of another employee of the tenant.
   *
   * @param entity - Employee data.
   * @param id - Optional identifier.
   * @returns The stored employee.
   */
  override async create(
    entity: NewEntity<Employee>,
    id?: string,
  ): Promise<Employee> {
    const sameTenant = [...this.items.values()].filter(
      (item) => item.tenant_id === entity.tenant_id,
    )
    const duplicate = sameTenant.some(
      (item) =>
        item.employee_number === entity.employee_number ||
        item.practitioner_ids.some((held) =>
          entity.practitioner_ids.some(
            (wanted) =>
              wanted.system === held.system && wanted.value === held.value,
          ),
        ),
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate employee', {
        operation: 'EmployeeRepository.create',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds an employee by tenant and number.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeNumber - Employee number.
   * @returns The employee, or `null`.
   */
  async findByNumber(
    tenantId: string,
    employeeNumber: string,
  ): Promise<Employee | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_number === employeeNumber &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the employee that holds a public registry number.
   *
   * @param tenantId - Tenant to search in.
   * @param system - Registry system.
   * @param value - The number.
   * @returns The employee, or `null`.
   */
  async findByPractitionerId(
    tenantId: string,
    system: string,
    value: string,
  ): Promise<Employee | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.practitioner_ids.some(
          (held) => held.system === system && held.value === value,
        ),
    )
  }

  /**
   * Returns one page of employees, ordered by employee number.
   *
   * @param tenantId - Tenant to search in.
   * @param options - Filters and paging.
   * @returns The page.
   */
  async findPage(
    tenantId: string,
    options: EmployeePageOptions,
  ): Promise<Page<Employee>> {
    const rows = this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (options.name === undefined ||
          item.display_name
            .toLowerCase()
            .includes(options.name.toLowerCase())) &&
        (options.employeeNumber === undefined ||
          item.employee_number.startsWith(options.employeeNumber)) &&
        (options.status === undefined ||
          item.employment_status === options.status) &&
        (options.workforceCategoryCode === undefined ||
          item.workforce_category.code === options.workforceCategoryCode) &&
        (options.isClinical === undefined ||
          item.is_clinical === options.isClinical) &&
        (options.unitId === undefined ||
          item.primary_assignment?.unit_id === options.unitId),
    ).sort((left, right) =>
      left.employee_number.localeCompare(right.employee_number),
    )
    const limit = options.limit ?? 10
    const offset = options.offset ?? 0
    return {
      data: rows.slice(offset, offset + limit),
      totalRecords: rows.length,
      first: offset,
      rows: limit,
      totalPages: Math.ceil(rows.length / limit),
      currentPage: Math.floor(offset / limit) + 1,
    }
  }
}

/**
 * The secret parts of a stored profile, kept apart from the model the way the Mongo implementation
 * stores them: only ciphertext.
 */
export interface StoredSecrets {
  birthDate: string | null
  identifiers: Map<string, string>
  bankAccounts: string[]
}

/**
 * In-memory employee private profile repository for tests. It encrypts, hashes and masks with a
 * real cipher, like the Mongo implementation, so tests exercise the actual secret handling: the
 * models it keeps hold masked values only, and the plain ones exist only as ciphertext.
 */
export class InMemoryEmployeePrivateProfiles
  extends InMemoryRepository<EmployeePrivateProfile>
  implements EmployeePrivateProfileRepository
{
  private readonly secrets = new Map<string, StoredSecrets>()

  /**
   * @param cipher - Cipher that encrypts and hashes the secret fields.
   */
  constructor(private readonly cipher: FieldCipher) {
    super()
  }

  /**
   * Refuses every generic write: the profile has its own writes.
   *
   * @throws Error always.
   */
  override async create(): Promise<EmployeePrivateProfile> {
    throw new Error('EmployeePrivateProfileRepository.create is not supported')
  }

  /**
   * Refuses every generic update.
   *
   * @throws Error always.
   */
  override async update(): Promise<EmployeePrivateProfile> {
    throw new Error('EmployeePrivateProfileRepository.update is not supported')
  }

  /**
   * Refuses every delete.
   *
   * @throws Error always.
   */
  override async delete(): Promise<void> {
    throw new Error('EmployeePrivateProfileRepository.delete is not supported')
  }

  /**
   * Refuses every soft delete.
   *
   * @throws Error always.
   */
  override async deleteSoft(): Promise<void> {
    throw new Error(
      'EmployeePrivateProfileRepository.deleteSoft is not supported',
    )
  }

  /**
   * Returns the ciphertext of everything secret and the stored models, for tests that check what is
   * stored.
   *
   * @returns The stored secrets and models of every profile.
   */
  storedData(): { secrets: StoredSecrets[]; models: EmployeePrivateProfile[] } {
    return {
      secrets: [...this.secrets.values()],
      models: [...this.items.values()],
    }
  }

  /**
   * Finds the profile of an employee, masked, with the birth date decrypted.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - Employee the profile belongs to.
   * @returns The profile, or `null`.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<EmployeePrivateProfile | null> {
    const profile = this.find(
      (item) => item.tenant_id === tenantId && item.employee_id === employeeId,
    )
    return profile ? this.withBirthDate(profile) : null
  }

  /**
   * Finds one identifier of an employee in full.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - Employee the profile belongs to.
   * @param system - Identifier system.
   * @returns The plain value and its profile, or `null`.
   */
  async findIdentifierValue(
    tenantId: string,
    employeeId: string,
    system: string,
  ): Promise<RevealedIdentifier | null> {
    const profile = this.find(
      (item) => item.tenant_id === tenantId && item.employee_id === employeeId,
    )
    const sealed = profile
      ? this.secrets.get(profile.id)?.identifiers.get(system)
      : undefined
    return profile && sealed
      ? {
          profile_id: profile.id,
          value: this.cipher.decrypt(tenantId, 'identifier_value', sealed),
        }
      : null
  }

  /**
   * Finds the employee that holds an identifier, by its hash.
   *
   * @param tenantId - Tenant to search in.
   * @param system - Identifier system.
   * @param value - Normalized plain value.
   * @returns The identifier of the employee, or `null`.
   */
  async findEmployeeIdByIdentifier(
    tenantId: string,
    system: string,
    value: string,
  ): Promise<string | null> {
    const hash = this.cipher.hash(tenantId, value)
    return (
      this.find(
        (item) =>
          item.tenant_id === tenantId &&
          item.identifiers.some(
            (held) => held.system === system && held.value_hash === hash,
          ),
      )?.employee_id ?? null
    )
  }

  /**
   * Replaces the profile fields.
   *
   * @param tenantId - Tenant of the employee.
   * @param employeeId - Employee the profile belongs to.
   * @param fields - The new fields.
   * @param options - Optional concurrency check.
   * @returns The profile after the write.
   */
  saveProfile(
    tenantId: string,
    employeeId: string,
    fields: ProfileFields,
    options?: UpdateOptions,
  ): Promise<EmployeePrivateProfile> {
    const { birth_date: birthDate, ...plain } = fields
    return this.write(tenantId, employeeId, plain, options, (secrets) => {
      secrets.birthDate =
        birthDate === null
          ? null
          : this.cipher.encrypt(tenantId, 'birth_date', birthDate)
    })
  }

  /**
   * Replaces the identifiers.
   *
   * @param tenantId - Tenant of the employee.
   * @param employeeId - Employee the profile belongs to.
   * @param identifiers - The new identifiers, with normalized plain values.
   * @param options - Optional concurrency check.
   * @returns The profile after the write.
   */
  replaceIdentifiers(
    tenantId: string,
    employeeId: string,
    identifiers: PersonIdentifierInput[],
    options?: UpdateOptions,
  ): Promise<EmployeePrivateProfile> {
    const hashes = identifiers.map((item) => ({
      system: item.system,
      hash: this.cipher.hash(tenantId, item.value),
    }))
    const taken = [...this.items.values()].some(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id !== employeeId &&
        item.identifiers.some((held) =>
          hashes.some(
            ({ system, hash }) =>
              system === held.system && hash === held.value_hash,
          ),
        ),
    )
    if (taken) {
      return Promise.reject(
        new RepositoryConflictError('duplicate identifier', {
          operation: 'EmployeePrivateProfileRepository.replaceIdentifiers',
        }),
      )
    }
    return this.write(
      tenantId,
      employeeId,
      {
        identifiers: identifiers.map((item, index) => ({
          type: item.type,
          system: item.system,
          issuing_country: item.issuing_country,
          value_masked: mask(item.value),
          value_hash: hashes[index].hash,
          period: item.period,
          verified_at: null,
        })),
      },
      options,
      (secrets) => {
        secrets.identifiers = new Map(
          identifiers.map((item) => [
            item.system,
            this.cipher.encrypt(tenantId, 'identifier_value', item.value),
          ]),
        )
      },
    )
  }

  /**
   * Replaces the bank accounts.
   *
   * @param tenantId - Tenant of the employee.
   * @param employeeId - Employee the profile belongs to.
   * @param accounts - The new accounts, with normalized plain numbers.
   * @param options - Optional concurrency check.
   * @returns The profile after the write.
   */
  replaceBankAccounts(
    tenantId: string,
    employeeId: string,
    accounts: BankAccountInput[],
    options?: UpdateOptions,
  ): Promise<EmployeePrivateProfile> {
    return this.write(
      tenantId,
      employeeId,
      {
        bank_accounts: accounts.map((item) => ({
          bank: item.bank,
          account_name: item.account_name,
          account_number_masked: mask(item.account_number),
          swift_bic: item.swift_bic,
          currency: item.currency,
          is_primary: item.is_primary,
        })),
      },
      options,
      (secrets) => {
        secrets.bankAccounts = accounts.map((item) =>
          this.cipher.encrypt(
            tenantId,
            'bank_account_number',
            item.account_number,
          ),
        )
      },
    )
  }

  /**
   * Creates the profile or changes some of its fields, with the same version rules as the Mongo
   * implementation.
   *
   * @param tenantId - Tenant of the employee.
   * @param employeeId - Employee the profile belongs to.
   * @param changes - Model fields to set.
   * @param options - Optional concurrency check.
   * @param seal - Stores the secret parts of the write.
   * @returns The profile after the write.
   */
  private async write(
    tenantId: string,
    employeeId: string,
    changes: Partial<EmployeePrivateProfile>,
    options: UpdateOptions | undefined,
    seal: (secrets: StoredSecrets) => void,
  ): Promise<EmployeePrivateProfile> {
    const expected = options?.expectedVersion
    const current = [...this.items.values()].find(
      (item) => item.tenant_id === tenantId && item.employee_id === employeeId,
    )
    if (
      (!current && expected !== undefined) ||
      (current && expected !== undefined && current.version !== expected)
    ) {
      throw new RepositoryConflictError('the profile changed', {
        operation: 'EmployeePrivateProfileRepository.write',
      })
    }
    let id: string
    if (current) {
      id = current.id
      this.items.set(id, {
        ...current,
        ...changes,
        version: current.version + 1,
        updated_at: new Date(),
      })
    } else {
      const created = await InMemoryRepository.prototype.create.call(this, {
        tenant_id: tenantId,
        employee_id: employeeId,
        birth_date: null,
        birth_place: null,
        nationalities: [],
        identifiers: [],
        personal_contacts: [],
        addresses: [],
        marital_status: null,
        religion: null,
        family_members: [],
        emergency_contacts: [],
        bank_accounts: [],
        tax_profile: [],
        ...changes,
      })
      id = created.id
      this.secrets.set(id, {
        birthDate: null,
        identifiers: new Map(),
        bankAccounts: [],
      })
    }
    seal(this.secrets.get(id) as StoredSecrets)
    return this.withBirthDate(
      structuredClone(this.items.get(id) as EmployeePrivateProfile),
    )
  }

  /**
   * Fills the decrypted birth date of a stored profile.
   *
   * @param profile - Profile with a `null` birth date, as stored.
   * @returns The profile with its birth date.
   * @throws RepositoryError when the birth date cannot be decrypted.
   */
  private withBirthDate(
    profile: EmployeePrivateProfile,
  ): EmployeePrivateProfile {
    const sealed = this.secrets.get(profile.id)?.birthDate
    if (!sealed) {
      return profile
    }
    try {
      return {
        ...profile,
        birth_date: this.cipher.decrypt(
          profile.tenant_id,
          'birth_date',
          sealed,
        ),
      }
    } catch {
      throw new RepositoryError('a stored value could not be decrypted', {
        operation: 'EmployeePrivateProfileRepository.findByEmployee',
      })
    }
  }
}

/**
 * In-memory employment contract repository for tests. Follows the Mongo unique indexes on tenant,
 * employer and number, and on tenant and employee for an active contract (when a write sets the
 * status to `active`).
 */
export class InMemoryEmploymentContracts
  extends InMemoryRepository<EmploymentContract>
  implements EmploymentContractRepository
{
  /**
   * Finds `active` contracts of every tenant after a cursor, in identifier order.
   *
   * @param afterId - Identifier of the last contract of the previous page, or `null`.
   * @param limit - Largest number of records.
   * @returns The contracts.
   */
  async findActiveForJobs(
    afterId: string | null,
    limit: number,
  ): Promise<EmploymentContract[]> {
    return this.filter(
      (item) =>
        item.status === 'active' &&
        !item.deleted_at &&
        (afterId === null || item.id > afterId),
    )
      .sort((left, right) => left.id.localeCompare(right.id))
      .slice(0, limit)
  }

  /**
   * Creates a contract, refusing a second one with the same tenant, employer and number, or a
   * second active one for an employee.
   *
   * @param entity - Contract data.
   * @param id - Optional identifier.
   * @returns The stored contract.
   */
  override async create(
    entity: NewEntity<EmploymentContract>,
    id?: string,
  ): Promise<EmploymentContract> {
    this.assertUnique(entity)
    return super.create(entity, id)
  }

  /**
   * Updates a contract, refusing a change to `active` while the employee has another active one.
   *
   * @param id - Contract identifier.
   * @param changes - Fields to change.
   * @param options - Optional concurrency check.
   * @returns The updated contract.
   */
  override async update(
    id: string,
    changes: EntityChanges<EmploymentContract>,
    options?: UpdateOptions,
  ): Promise<EmploymentContract> {
    const current = this.items.get(id)
    if (current && changes.status === 'active') {
      this.assertUnique({ ...current, status: 'active' }, id)
    }
    return super.update(id, changes, options)
  }

  /**
   * Finds a contract by tenant, employer and number.
   *
   * @param tenantId - Tenant to search in.
   * @param organizationId - Employer.
   * @param contractNumber - Contract number.
   * @returns The contract, or `null`.
   */
  async findByNumber(
    tenantId: string,
    organizationId: string,
    contractNumber: string,
  ): Promise<EmploymentContract | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.organization_id === organizationId &&
        item.contract_number === contractNumber &&
        !item.deleted_at,
    )
  }

  /**
   * Finds every contract of an employee, newest start first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The contracts.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<EmploymentContract[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at,
    ).sort((left, right) => right.period.start.localeCompare(left.period.start))
  }

  /**
   * Finds the active contract of an employee.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The active contract, or `null`.
   */
  async findActiveByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<EmploymentContract | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the contract that renews another one.
   *
   * @param tenantId - Tenant to search in.
   * @param previousContractId - The contract that is renewed.
   * @returns The renewal, or `null`.
   */
  async findRenewal(
    tenantId: string,
    previousContractId: string,
  ): Promise<EmploymentContract | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.previous_contract_id === previousContractId &&
        !item.deleted_at,
    )
  }

  /**
   * Applies the unique indexes to a contract that is about to be stored.
   *
   * @param contract - The contract as it will be stored.
   * @param ownId - Identifier of the contract itself, when it already exists.
   * @throws RepositoryConflictError when an index would be broken.
   */
  private assertUnique(
    contract: Pick<
      EmploymentContract,
      | 'tenant_id'
      | 'organization_id'
      | 'contract_number'
      | 'employee_id'
      | 'status'
    >,
    ownId?: string,
  ): void {
    const others = [...this.items.values()].filter(
      (item) => item.tenant_id === contract.tenant_id && item.id !== ownId,
    )
    const duplicateNumber =
      ownId === undefined &&
      others.some(
        (item) =>
          item.organization_id === contract.organization_id &&
          item.contract_number === contract.contract_number,
      )
    const secondActive =
      contract.status === 'active' &&
      others.some(
        (item) =>
          item.employee_id === contract.employee_id && item.status === 'active',
      )
    if (duplicateNumber || secondActive) {
      throw new RepositoryConflictError('duplicate contract', {
        operation: 'EmploymentContractRepository.write',
      })
    }
  }
}

/**
 * In-memory `PositionAssignmentRepository` for tests. It applies the unique indexes of the Mongo
 * collection: one open primary assignment per employee, and one open holder per head-of-unit
 * position.
 */
export class InMemoryPositionAssignments
  extends InMemoryRepository<PositionAssignment>
  implements PositionAssignmentRepository
{
  /**
   * Creates an assignment, refusing a second open primary for an employee or a second open holder
   * of a head position.
   *
   * @param entity - Assignment data.
   * @param id - Optional identifier.
   * @returns The stored assignment.
   */
  override async create(
    entity: NewEntity<PositionAssignment>,
    id?: string,
  ): Promise<PositionAssignment> {
    this.assertUnique(entity)
    return super.create(entity, id)
  }

  /**
   * Finds every assignment of an employee, newest start first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The assignments.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<PositionAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at,
    ).sort((left, right) => right.period.start.localeCompare(left.period.start))
  }

  /**
   * Finds the open assignments of an employee.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The open assignments.
   */
  async findOpenByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<PositionAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.is_open &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the open primary assignments of a facility after a cursor, in identifier order.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param afterId - Cursor, or `null`.
   * @param limit - Largest number of records.
   * @returns The assignments.
   */
  async findOpenPrimaryByFacility(
    tenantId: string,
    facilityId: string,
    afterId: string | null,
    limit: number,
  ): Promise<PositionAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.is_primary &&
        item.is_open &&
        !item.deleted_at &&
        (afterId === null || item.id > afterId),
    )
      .sort((left, right) => left.id.localeCompare(right.id))
      .slice(0, limit)
  }

  /**
   * Finds the open assignments of a position.
   *
   * @param tenantId - Tenant to search in.
   * @param positionId - The position.
   * @returns The open assignments.
   */
  async findOpenByPosition(
    tenantId: string,
    positionId: string,
  ): Promise<PositionAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.position_id === positionId &&
        item.is_open &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the assignments of a unit, ordered by start date and then identifier.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - The unit.
   * @param query - Optional status filter and paging.
   * @returns The assignments.
   */
  async findByUnit(
    tenantId: string,
    unitId: string,
    query: UnitAssignmentQuery = {},
  ): Promise<PositionAssignment[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        (!query.status || item.status === query.status) &&
        !item.deleted_at,
    )
      .sort(
        (left, right) =>
          left.period.start.localeCompare(right.period.start) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Tells whether a unit has an open assignment.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - The unit.
   * @returns True when one exists.
   */
  async findAnyOpenInUnit(tenantId: string, unitId: string): Promise<boolean> {
    return (
      this.find(
        (item) =>
          item.tenant_id === tenantId &&
          item.unit_id === unitId &&
          item.is_open &&
          !item.deleted_at,
      ) !== null
    )
  }

  /**
   * Applies the unique indexes to an assignment that is about to be stored.
   *
   * @param assignment - The assignment as it will be stored.
   * @throws RepositoryConflictError when an index would be broken.
   */
  private assertUnique(
    assignment: Pick<
      PositionAssignment,
      | 'tenant_id'
      | 'employee_id'
      | 'unit_id'
      | 'is_primary'
      | 'is_head_of_unit'
      | 'is_open'
    >,
  ): void {
    if (!assignment.is_open) {
      return
    }
    const others = [...this.items.values()].filter(
      (item) => item.tenant_id === assignment.tenant_id && item.is_open,
    )
    const secondPrimary =
      assignment.is_primary &&
      others.some(
        (item) =>
          item.is_primary && item.employee_id === assignment.employee_id,
      )
    const secondHead =
      assignment.is_head_of_unit &&
      others.some(
        (item) => item.is_head_of_unit && item.unit_id === assignment.unit_id,
      )
    if (secondPrimary || secondHead) {
      throw new RepositoryConflictError('duplicate assignment', {
        operation: 'PositionAssignmentRepository.write',
      })
    }
  }
}

/**
 * In-memory `CommitteeMembershipRepository` for tests. It applies the unique indexes of the Mongo
 * collection: one active membership per person per committee of a facility, and one active chair
 * and one active secretary per committee.
 */
export class InMemoryCommitteeMemberships
  extends InMemoryRepository<CommitteeMembership>
  implements CommitteeMembershipRepository
{
  /**
   * Creates a membership, refusing a second active one for the same person and committee, or a
   * second active chair or secretary.
   *
   * @param entity - Membership data.
   * @param id - Optional identifier.
   * @returns The stored membership.
   */
  override async create(
    entity: NewEntity<CommitteeMembership>,
    id?: string,
  ): Promise<CommitteeMembership> {
    this.assertUnique(entity)
    return super.create(entity, id)
  }

  /**
   * Finds the memberships of a facility's committees.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param query - Optional filters and paging.
   * @returns The memberships, ordered by committee code, start date and identifier.
   */
  async findByFacility(
    tenantId: string,
    facilityId: string,
    query: FacilityMembershipQuery = {},
  ): Promise<CommitteeMembership[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        !item.deleted_at &&
        (!query.committee || item.committee.code === query.committee) &&
        (!query.role || item.role.code === query.role) &&
        (!query.status || item.status === query.status),
    )
      .sort(
        (left, right) =>
          left.committee.code.localeCompare(right.committee.code) ||
          left.period.start.localeCompare(right.period.start) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds every active membership of an employee.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The memberships.
   */
  async findActiveByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<CommitteeMembership[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the active membership of an employee in one committee of a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param facilityId - The facility.
   * @param committeeCode - Committee code.
   * @returns The active membership, or `null`.
   */
  async findActiveForEmployee(
    tenantId: string,
    employeeId: string,
    facilityId: string,
    committeeCode: string,
  ): Promise<CommitteeMembership | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.facility_id === facilityId &&
        item.committee.code === committeeCode &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the active membership with a given role in one committee of a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param committeeCode - Committee code.
   * @param roleCode - Role code.
   * @returns The first active membership with that role, or `null`.
   */
  async findActiveByRole(
    tenantId: string,
    facilityId: string,
    committeeCode: string,
    roleCode: string,
  ): Promise<CommitteeMembership | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.committee.code === committeeCode &&
        item.role.code === roleCode &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }

  /**
   * Applies the unique indexes to a membership that is about to be stored.
   *
   * @param membership - The membership as it will be stored.
   * @throws RepositoryConflictError when an index would be broken.
   */
  private assertUnique(
    membership: Pick<
      CommitteeMembership,
      'tenant_id' | 'employee_id' | 'facility_id' | 'committee' | 'role' | 'status'
    >,
  ): void {
    if (membership.status !== 'active') {
      return
    }
    const others = [...this.items.values()].filter(
      (item) =>
        item.tenant_id === membership.tenant_id &&
        item.facility_id === membership.facility_id &&
        item.committee.code === membership.committee.code &&
        item.status === 'active',
    )
    const secondRole = others.some(
      (item) => item.employee_id === membership.employee_id,
    )
    const secondSingle =
      (membership.role.code === 'chair' ||
        membership.role.code === 'secretary') &&
      others.some((item) => item.role.code === membership.role.code)
    if (secondRole || secondSingle) {
      throw new RepositoryConflictError('duplicate membership', {
        operation: 'CommitteeMembershipRepository.write',
      })
    }
  }
}

/**
 * In-memory `ProfessionalLicenseRepository` for tests. It applies the unique indexes of the Mongo
 * collection: one live record per tenant, type and normalized number, and at most one valid
 * practice permit per employee, profession and facility.
 */
export class InMemoryProfessionalLicenses
  extends InMemoryRepository<ProfessionalLicense>
  implements ProfessionalLicenseRepository
{
  /**
   * Creates a licence, refusing a second live one with the same type and number.
   *
   * @param entity - Licence data.
   * @param id - Optional identifier.
   * @returns The stored licence.
   */
  override async create(
    entity: NewEntity<ProfessionalLicense>,
    id?: string,
  ): Promise<ProfessionalLicense> {
    this.assertUnique(entity)
    return super.create(entity, id)
  }

  /**
   * Finds `valid` licences of every tenant that expire before a date, oldest expiry first.
   *
   * @param date - Local date.
   * @param limit - Largest number of records.
   * @returns The licences.
   */
  async findValidExpiredBefore(
    date: string,
    limit: number,
  ): Promise<ProfessionalLicense[]> {
    return [...this.items.values()]
      .filter(
        (license) =>
          !license.deleted_at &&
          license.status === 'valid' &&
          license.expiry_date !== null &&
          license.expiry_date < date,
      )
      .sort((a, b) =>
        `${a.expiry_date}${a.id}`.localeCompare(`${b.expiry_date}${b.id}`),
      )
      .slice(0, limit)
  }

  /**
   * Updates a licence, refusing a change to `valid` while another valid practice permit exists
   * for the same employee, profession and facility.
   *
   * @param id - Licence identifier.
   * @param changes - Fields to change.
   * @param options - Optional concurrency check.
   * @returns The updated licence.
   */
  override async update(
    id: string,
    changes: EntityChanges<ProfessionalLicense>,
    options?: UpdateOptions,
  ): Promise<ProfessionalLicense> {
    const current = this.items.get(id)
    if (current && changes.status === 'valid') {
      this.assertUnique({ ...current, status: 'valid' }, id)
    }
    return super.update(id, changes, options)
  }

  /**
   * Finds every licence of an employee, newest issue date first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The licences.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<ProfessionalLicense[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at,
    ).sort((left, right) => right.issue_date.localeCompare(left.issue_date))
  }

  /**
   * Finds licences of the tenant with optional filters and paging.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The licences.
   */
  async findByFilter(
    tenantId: string,
    query: LicenseQuery = {},
  ): Promise<ProfessionalLicense[]> {
    const offset = query.offset ?? 0
    const expiry =
      query.expiresFrom !== undefined || query.expiresTo !== undefined
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.status || item.status === query.status) &&
        (!query.licenseType || item.license_type.code === query.licenseType) &&
        (!query.facilityId ||
          item.practice_location?.facility_id === query.facilityId) &&
        (query.expiresFrom === undefined ||
          (item.expiry_date !== null && item.expiry_date >= query.expiresFrom)) &&
        (query.expiresTo === undefined ||
          (item.expiry_date !== null && item.expiry_date <= query.expiresTo)),
    )
      .sort(
        (left, right) =>
          (expiry
            ? (left.expiry_date ?? '').localeCompare(right.expiry_date ?? '')
            : 0) || left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the live licence with a document number and type.
   *
   * @param tenantId - Tenant to search in.
   * @param typeSystem - Licence type system.
   * @param typeCode - Licence type code.
   * @param normalizedNumber - Normalized document number.
   * @returns The licence, or `null`.
   */
  async findLiveByNumber(
    tenantId: string,
    typeSystem: string,
    typeCode: string,
    normalizedNumber: string,
  ): Promise<ProfessionalLicense | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.license_type.system === typeSystem &&
        item.license_type.code === typeCode &&
        item.document_number_normalized === normalizedNumber &&
        item.is_live &&
        !item.deleted_at,
    )
  }

  /**
   * Applies the unique indexes to a licence that is about to be stored.
   *
   * @param license - The licence as it will be stored.
   * @param ownId - Identifier of the licence itself, when it already exists.
   * @throws RepositoryConflictError when an index would be broken.
   */
  private assertUnique(
    license: Pick<
      ProfessionalLicense,
      | 'tenant_id'
      | 'employee_id'
      | 'license_type'
      | 'document_number_normalized'
      | 'is_live'
      | 'status'
      | 'eligibility_role'
      | 'profession'
      | 'practice_location'
    >,
    ownId?: string,
  ): void {
    const others = [...this.items.values()].filter(
      (item) => item.tenant_id === license.tenant_id && item.id !== ownId,
    )
    const duplicateNumber =
      ownId === undefined &&
      license.is_live &&
      others.some(
        (item) =>
          item.is_live &&
          item.license_type.system === license.license_type.system &&
          item.license_type.code === license.license_type.code &&
          item.document_number_normalized === license.document_number_normalized,
      )
    const facilityId = license.practice_location?.facility_id ?? null
    const secondPermit =
      license.status === 'valid' &&
      license.eligibility_role === 'practice_permit' &&
      facilityId !== null &&
      others.some(
        (item) =>
          item.status === 'valid' &&
          item.eligibility_role === 'practice_permit' &&
          item.employee_id === license.employee_id &&
          item.profession.system === license.profession.system &&
          item.profession.code === license.profession.code &&
          item.practice_location?.facility_id === facilityId,
      )
    if (duplicateNumber || secondPermit) {
      throw new RepositoryConflictError('duplicate license', {
        operation: 'ProfessionalLicenseRepository.write',
      })
    }
  }
}

/**
 * In-memory `CpdRecordRepository` for tests.
 */
export class InMemoryCpdRecords
  extends InMemoryRepository<CpdRecord>
  implements CpdRecordRepository
{
  /**
   * Finds the credit records of an employee, newest activity date first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param query - Optional filters and paging.
   * @returns The records.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
    query: CpdRecordQuery = {},
  ): Promise<CpdRecord[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        (!query.creditSystem ||
          item.credit_system.code === query.creditSystem) &&
        (!query.status || item.status === query.status),
    )
      .sort(
        (left, right) =>
          right.activity_date.localeCompare(left.activity_date) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the accepted records of an employee in one credit system inside a period.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param creditSystem - The credit system.
   * @param from - First day of the period.
   * @param to - Last day of the period.
   * @returns The accepted records.
   */
  async findAcceptedInCycle(
    tenantId: string,
    employeeId: string,
    creditSystem: { system: string; code: string },
    from: string,
    to: string,
  ): Promise<CpdRecord[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.status === 'accepted' &&
        item.credit_system.system === creditSystem.system &&
        item.credit_system.code === creditSystem.code &&
        item.activity_date >= from &&
        item.activity_date <= to &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory `CpdSummaryRepository` for tests. It applies the unique index of the Mongo
 * collection: one summary per tenant, employee and credit system.
 */
export class InMemoryCpdSummaries
  extends InMemoryRepository<CpdSummary>
  implements CpdSummaryRepository
{
  /**
   * Creates a summary, refusing a second one for the same employee and credit system.
   *
   * @param entity - Summary data.
   * @param id - Optional identifier.
   * @returns The stored summary.
   */
  override async create(
    entity: NewEntity<CpdSummary>,
    id?: string,
  ): Promise<CpdSummary> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.employee_id === entity.employee_id &&
        item.credit_system.system === entity.credit_system.system &&
        item.credit_system.code === entity.credit_system.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate summary', {
        operation: 'CpdSummaryRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds the summaries of an employee, ordered by credit system code.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The summaries.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<CpdSummary[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at,
    ).sort((left, right) =>
      left.credit_system.code.localeCompare(right.credit_system.code),
    )
  }

  /**
   * Finds the summary of an employee in one credit system.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param creditSystem - Credit system code system.
   * @param creditCode - Credit system code.
   * @returns The summary, or `null`.
   */
  async findByEmployeeAndSystem(
    tenantId: string,
    employeeId: string,
    creditSystem: string,
    creditCode: string,
  ): Promise<CpdSummary | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.credit_system.system === creditSystem &&
        item.credit_system.code === creditCode &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory `PrivilegeCatalogRepository` for tests. It applies the unique index of the Mongo
 * collection: one item per tenant and code.
 */
export class InMemoryPrivilegeCatalog
  extends InMemoryRepository<PrivilegeCatalogItem>
  implements PrivilegeCatalogRepository
{
  /**
   * Creates an item, refusing a second one with the same tenant and code.
   *
   * @param entity - Item data.
   * @param id - Optional identifier.
   * @returns The stored item.
   */
  override async create(
    entity: NewEntity<PrivilegeCatalogItem>,
    id?: string,
  ): Promise<PrivilegeCatalogItem> {
    const duplicate = [...this.items.values()].some(
      (item) =>
        item.tenant_id === entity.tenant_id && item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate privilege', {
        operation: 'PrivilegeCatalogRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds an item by its code.
   *
   * @param tenantId - Tenant to search in.
   * @param code - Catalog code.
   * @returns The item, or `null`.
   */
  async findByCode(
    tenantId: string,
    code: string,
  ): Promise<PrivilegeCatalogItem | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId && item.code === code && !item.deleted_at,
    )
  }

  /**
   * Finds catalog items ordered by code.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The items.
   */
  async findByFilter(
    tenantId: string,
    query: PrivilegeQuery = {},
  ): Promise<PrivilegeCatalogItem[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.committee || item.committee.code === query.committee) &&
        (!query.profession ||
          item.professions.some((coding) => coding.code === query.profession)) &&
        (!query.status || item.status === query.status) &&
        (!query.facilityId ||
          item.facility_ids.length === 0 ||
          item.facility_ids.includes(query.facilityId)),
    )
      .sort((left, right) => left.code.localeCompare(right.code))
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `CredentialApplicationRepository` for tests.
 */
export class InMemoryCredentialApplications
  extends InMemoryRepository<CredentialApplication>
  implements CredentialApplicationRepository
{
  /**
   * Finds the open applications of an applicant.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The applicant.
   * @returns The applications.
   */
  async findOpenByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<CredentialApplication[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        !['approved', 'rejected', 'withdrawn'].includes(item.status),
    )
  }

  /**
   * Finds the open renewal application of an SPK.
   *
   * @param tenantId - Tenant to search in.
   * @param previousAppointmentId - The SPK being renewed or extended.
   * @returns The open application, or `null`.
   */
  async findOpenRenewal(
    tenantId: string,
    previousAppointmentId: string,
  ): Promise<CredentialApplication | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.previous_appointment_id === previousAppointmentId &&
        !['approved', 'rejected', 'withdrawn'].includes(item.status) &&
        !item.deleted_at,
    )
  }

  /**
   * Finds applications, the oldest status first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The applications.
   */
  async findByFilter(
    tenantId: string,
    query: ApplicationQuery = {},
  ): Promise<CredentialApplication[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.status || item.status === query.status) &&
        (!query.committee || item.committee.code === query.committee) &&
        (!query.facilityId ||
          item.credentialing_facility_id === query.facilityId) &&
        (!query.employeeId || item.employee_id === query.employeeId) &&
        (!query.statusBefore ||
          item.status_since.getTime() <= query.statusBefore.getTime()),
    )
      .sort(
        (left, right) =>
          left.status_since.getTime() - right.status_since.getTime() ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `CredentialAssessmentRepository` for tests. It applies the unique index of the Mongo
 * collection: one assessment per assessor and privilege of an application. Assessments are never
 * updated, so `update` is refused like the Mongo repository does.
 */
export class InMemoryCredentialAssessments
  extends InMemoryRepository<CredentialAssessment>
  implements CredentialAssessmentRepository
{
  /**
   * Creates an assessment, refusing a second one for the same assessor and privilege.
   *
   * @param entity - Assessment data.
   * @param id - Optional identifier.
   * @returns The stored assessment.
   */
  override async create(
    entity: NewEntity<CredentialAssessment>,
    id?: string,
  ): Promise<CredentialAssessment> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.application_id === entity.application_id &&
        item.assessor_employee_id === entity.assessor_employee_id &&
        item.catalog_item_id === entity.catalog_item_id,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate assessment', {
        operation: 'CredentialAssessmentRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds every assessment of an application, oldest first.
   *
   * @param tenantId - Tenant to search in.
   * @param applicationId - The application.
   * @returns The assessments.
   */
  async findByApplication(
    tenantId: string,
    applicationId: string,
  ): Promise<CredentialAssessment[]> {
    return this.ordered(
      (item) =>
        item.tenant_id === tenantId &&
        item.application_id === applicationId &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the assessments one assessor made of an application.
   *
   * @param tenantId - Tenant to search in.
   * @param applicationId - The application.
   * @param assessorEmployeeId - The assessor.
   * @returns The assessments.
   */
  async findByAssessor(
    tenantId: string,
    applicationId: string,
    assessorEmployeeId: string,
  ): Promise<CredentialAssessment[]> {
    return this.ordered(
      (item) =>
        item.tenant_id === tenantId &&
        item.application_id === applicationId &&
        item.assessor_employee_id === assessorEmployeeId &&
        !item.deleted_at,
    )
  }

  /**
   * Refuses every update: assessments are never edited.
   *
   * @returns Never.
   * @throws RepositoryError always.
   */
  override async update(): Promise<CredentialAssessment> {
    throw new RepositoryError('update is not supported', {
      operation: 'CredentialAssessmentRepository.update',
    })
  }

  /**
   * Filters and orders by the time of the assessment, then by identifier.
   *
   * @param predicate - Which assessments to keep.
   * @returns The assessments, oldest first.
   */
  private ordered(
    predicate: (item: CredentialAssessment) => boolean,
  ): CredentialAssessment[] {
    return this.filter(predicate).sort(
      (left, right) =>
        left.assessed_at.getTime() - right.assessed_at.getTime() ||
        left.id.localeCompare(right.id),
    )
  }
}

/**
 * In-memory `ClinicalAppointmentRepository` for tests. It applies the unique indexes of the Mongo
 * collection: one letter number per tenant, and one current regular appointment per employee and
 * credentialing facility.
 */
export class InMemoryClinicalAppointments
  extends InMemoryRepository<ClinicalAppointment>
  implements ClinicalAppointmentRepository
{
  /**
   * Finds current appointments of every tenant that end on or before a date, soonest end first.
   *
   * @param date - Local date.
   * @param limit - Largest number of records.
   * @returns The appointments.
   */
  async findCurrentEndedOnOrBefore(
    date: string,
    limit: number,
  ): Promise<ClinicalAppointment[]> {
    return [...this.items.values()]
      .filter(
        (appointment) =>
          !appointment.deleted_at &&
          (appointment.status === 'active' ||
            appointment.status === 'suspended') &&
          appointment.valid_period.end <= date,
      )
      .sort((a, b) =>
        `${a.valid_period.end}${a.id}`.localeCompare(
          `${b.valid_period.end}${b.id}`,
        ),
      )
      .slice(0, limit)
  }

  /**
   * Creates an appointment, refusing a duplicate number or a second current regular one.
   *
   * @param entity - Appointment data.
   * @param id - Optional identifier.
   * @returns The stored appointment.
   */
  override async create(
    entity: NewEntity<ClinicalAppointment>,
    id?: string,
  ): Promise<ClinicalAppointment> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        (item.appointment_number === entity.appointment_number ||
          (entity.is_current &&
            !entity.is_temporary &&
            item.is_current &&
            !item.is_temporary &&
            item.employee_id === entity.employee_id &&
            item.credentialing_facility_id === entity.credentialing_facility_id)),
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate appointment', {
        operation: 'ClinicalAppointmentRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds an appointment by its letter number.
   *
   * @param tenantId - Tenant to search in.
   * @param appointmentNumber - The SPK letter number.
   * @returns The appointment, or `null`.
   */
  async findByNumber(
    tenantId: string,
    appointmentNumber: string,
  ): Promise<ClinicalAppointment | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.appointment_number === appointmentNumber &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the current regular appointment of an employee at a credentialing facility.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The practitioner.
   * @param facilityId - The credentialing facility.
   * @returns The appointment, or `null`.
   */
  async findCurrentRegular(
    tenantId: string,
    employeeId: string,
    facilityId: string,
  ): Promise<ClinicalAppointment | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.credentialing_facility_id === facilityId &&
        item.is_current &&
        !item.is_temporary &&
        !item.deleted_at,
    )
  }

  /**
   * Finds appointments, the soonest end of validity first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The appointments.
   */
  async findByFilter(
    tenantId: string,
    query: AppointmentQuery = {},
  ): Promise<ClinicalAppointment[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.status || item.status === query.status) &&
        (query.current === undefined || item.is_current === query.current) &&
        (!query.employeeId || item.employee_id === query.employeeId) &&
        (!query.facilityId || item.facility_ids.includes(query.facilityId)) &&
        (!query.unitId || item.unit_ids.includes(query.unitId)) &&
        (!query.endOnOrBefore || item.valid_period.end <= query.endOnOrBefore),
    )
      .sort(
        (left, right) =>
          left.valid_period.end.localeCompare(right.valid_period.end) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds one practitioner's appointments, the newest start of validity first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The practitioner.
   * @param paging - Optional paging.
   * @returns The appointments.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
    paging: AppointmentPaging = {},
  ): Promise<ClinicalAppointment[]> {
    const offset = paging.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at,
    )
      .sort(
        (left, right) =>
          right.valid_period.start.localeCompare(left.valid_period.start) ||
          right.id.localeCompare(left.id),
      )
      .slice(offset, offset + (paging.limit ?? 10))
  }
}

/**
 * In-memory `PrivilegeGrantRepository` for tests. It applies the unique index of the Mongo
 * collection: one grant of a privilege per appointment.
 */
export class InMemoryPrivilegeGrants
  extends InMemoryRepository<PrivilegeGrant>
  implements PrivilegeGrantRepository
{
  /**
   * Creates a grant, refusing a second grant of the same privilege in the same appointment.
   *
   * @param entity - Grant data.
   * @param id - Optional identifier.
   * @returns The stored grant.
   */
  override async create(
    entity: NewEntity<PrivilegeGrant>,
    id?: string,
  ): Promise<PrivilegeGrant> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.appointment_id === entity.appointment_id &&
        item.catalog_item_id === entity.catalog_item_id,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate grant', {
        operation: 'PrivilegeGrantRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds the grants of an appointment, ordered by privilege code.
   *
   * @param tenantId - Tenant to search in.
   * @param appointmentId - The SPK.
   * @returns The grants.
   */
  async findByAppointment(
    tenantId: string,
    appointmentId: string,
  ): Promise<PrivilegeGrant[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.appointment_id === appointmentId &&
        !item.deleted_at,
    ).sort(
      (left, right) =>
        left.code.localeCompare(right.code) || left.id.localeCompare(right.id),
    )
  }

  /**
   * Finds an active full grant of a privilege held by an employee in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param catalogItemId - The privilege.
   * @param employeeId - The would-be supervisor.
   * @param facilityId - A facility the grant must cover.
   * @returns The grant, or `null`.
   */
  async findActiveFullGrant(
    tenantId: string,
    catalogItemId: string,
    employeeId: string,
    facilityId: string,
  ): Promise<PrivilegeGrant | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.catalog_item_id === catalogItemId &&
        item.employee_id === employeeId &&
        item.facility_ids.includes(facilityId) &&
        item.status === 'active' &&
        item.condition === 'full' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds grants for the privilege directory, ordered by privilege code.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The grants.
   */
  async findByFilter(
    tenantId: string,
    query: GrantQuery = {},
  ): Promise<PrivilegeGrant[]> {
    const offset = query.offset ?? 0
    const open = (item: PrivilegeGrant): boolean =>
      item.flag !== null && item.flag.resolved_at === null
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.catalogItemId || item.catalog_item_id === query.catalogItemId) &&
        (!query.employeeId || item.employee_id === query.employeeId) &&
        (!query.appointmentId || item.appointment_id === query.appointmentId) &&
        (!query.status || item.status === query.status) &&
        (!query.condition || item.condition === query.condition) &&
        (!query.facilityId || item.facility_ids.includes(query.facilityId)) &&
        (!query.unitId || item.unit_ids.includes(query.unitId)) &&
        (query.flagged === undefined || open(item) === query.flagged),
    )
      .sort(
        (left, right) =>
          left.code.localeCompare(right.code) || left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the grants that name a grant as their supervisor's grant.
   *
   * @param tenantId - Tenant to search in.
   * @param grantId - The supervisor's own grant.
   * @returns The supervised grants.
   */
  async findBySupervisorGrant(
    tenantId: string,
    grantId: string,
  ): Promise<PrivilegeGrant[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.supervisor?.grant_id === grantId &&
        !item.deleted_at,
    ).sort(
      (left, right) =>
        left.code.localeCompare(right.code) || left.id.localeCompare(right.id),
    )
  }
}

/**
 * In-memory `ShiftDefinitionRepository` for tests. It applies the unique index of the Mongo
 * collection: one code per facility, retired shifts included.
 */
export class InMemoryShiftDefinitions
  extends InMemoryRepository<ShiftDefinition>
  implements ShiftDefinitionRepository
{
  /**
   * Creates a shift, refusing a second one with the same code in the facility.
   *
   * @param entity - Shift data.
   * @param id - Optional identifier.
   * @returns The stored shift.
   */
  override async create(
    entity: NewEntity<ShiftDefinition>,
    id?: string,
  ): Promise<ShiftDefinition> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.facility_id === entity.facility_id &&
        item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate shift code', {
        operation: 'ShiftDefinitionRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds a shift by its code in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param code - Shift code.
   * @returns The shift, or `null`.
   */
  async findByCode(
    tenantId: string,
    facilityId: string,
    code: string,
  ): Promise<ShiftDefinition | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.code === code &&
        !item.deleted_at,
    )
  }

  /**
   * Finds shifts, ordered by facility and code.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The shifts.
   */
  async findByFilter(
    tenantId: string,
    query: ShiftQuery = {},
  ): Promise<ShiftDefinition[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.facilityId || item.facility_id === query.facilityId) &&
        (!query.status || item.status === query.status) &&
        (!query.type || item.type === query.type) &&
        (!query.allowsUnitId ||
          item.unit_ids.length === 0 ||
          item.unit_ids.includes(query.allowsUnitId)),
    )
      .sort(
        (left, right) =>
          left.facility_id.localeCompare(right.facility_id) ||
          left.code.localeCompare(right.code),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `HolidayCalendarRepository` for tests. It applies the unique index of the Mongo
 * collection: one calendar per tenant, code and year.
 */
export class InMemoryHolidayCalendars
  extends InMemoryRepository<HolidayCalendar>
  implements HolidayCalendarRepository
{
  /**
   * Creates a calendar, refusing a second one with the same code and year.
   *
   * @param entity - Calendar data.
   * @param id - Optional identifier.
   * @returns The stored calendar.
   */
  override async create(
    entity: NewEntity<HolidayCalendar>,
    id?: string,
  ): Promise<HolidayCalendar> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.code === entity.code &&
        item.year === entity.year,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate calendar', {
        operation: 'HolidayCalendarRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds the calendars of every tenant with an active day of one kind on a date.
   *
   * @param kind - The kind of day.
   * @param date - Local date.
   * @returns The calendars.
   */
  async findWithKindOnDate(
    kind: HolidayEntry['kind'],
    date: string,
  ): Promise<HolidayCalendar[]> {
    return this.filter(
      (item) =>
        !item.deleted_at &&
        item.holidays.some(
          (holiday) =>
            holiday.date === date &&
            holiday.kind === kind &&
            holiday.status === 'active',
        ),
    )
  }

  /**
   * Finds the calendar of a code in a year.
   *
   * @param tenantId - Tenant to search in.
   * @param code - Calendar code.
   * @param year - Calendar year.
   * @returns The calendar, or `null`.
   */
  async findByCodeAndYear(
    tenantId: string,
    code: string,
    year: number,
  ): Promise<HolidayCalendar | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.code === code &&
        item.year === year &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the tenant's calendars, ordered by code and then year, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The calendars.
   */
  async findByFilter(
    tenantId: string,
    query: HolidayCalendarQuery = {},
  ): Promise<HolidayCalendar[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.code || item.code === query.code) &&
        (query.year === undefined || item.year === query.year) &&
        (!query.country || item.country === query.country),
    )
      .sort(
        (left, right) =>
          left.code.localeCompare(right.code) || right.year - left.year,
      )
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `HrImportRepository` for tests.
 */
export class InMemoryHrImports
  extends InMemoryRepository<HrImport>
  implements HrImportRepository
{
  /**
   * Finds imports, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The imports.
   */
  async findByFilter(
    tenantId: string,
    query: HrImportQuery = {},
  ): Promise<HrImport[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.kind || item.kind === query.kind) &&
        (!query.status || item.status === query.status) &&
        (!query.sha256 || item.file.sha256 === query.sha256) &&
        (query.rosterId === undefined ||
          ('roster_id' in item.target &&
            item.target.roster_id === query.rosterId)) &&
        (query.calendarCode === undefined ||
          ('calendar_code' in item.target &&
            item.target.calendar_code === query.calendarCode)) &&
        (query.facilityId === undefined ||
          ('facility_id' in item.target &&
            item.target.facility_id === query.facilityId)) &&
        (query.year === undefined ||
          ('year' in item.target && item.target.year === query.year)),
    )
      .sort(
        (left, right) =>
          (right.created_at?.getTime() ?? 0) - (left.created_at?.getTime() ?? 0),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `CoverageRequirementRepository` for tests. The Mongo collection has no unique index,
 * so neither has this fake (the duplicate rule is the service's, HR plan 5.3 CR9).
 */
export class InMemoryCoverageRequirements
  extends InMemoryRepository<CoverageRequirement>
  implements CoverageRequirementRepository
{
  /**
   * Finds requirements, ordered by unit, shift and period start.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The requirements.
   */
  async findByFilter(
    tenantId: string,
    query: CoverageQuery = {},
  ): Promise<CoverageRequirement[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.unitId || item.unit_id === query.unitId) &&
        (!query.shiftId || item.shift_definition_id === query.shiftId) &&
        (!query.status || item.status === query.status) &&
        (!query.dayPattern || item.day_pattern === query.dayPattern) &&
        (!query.onDate ||
          (item.period.start <= query.onDate &&
            (item.period.end === null || item.period.end >= query.onDate))),
    )
      .sort(
        (left, right) =>
          left.unit_id.localeCompare(right.unit_id) ||
          left.shift_definition_id.localeCompare(right.shift_definition_id) ||
          left.period.start.localeCompare(right.period.start),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the active requirements that use a shift.
   *
   * @param tenantId - Tenant to search in.
   * @param shiftId - The shift.
   * @param limit - Most requirements to return.
   * @returns The requirements.
   */
  async findActiveByShift(
    tenantId: string,
    shiftId: string,
    limit: number,
  ): Promise<CoverageRequirement[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.shift_definition_id === shiftId &&
        item.status === 'active' &&
        !item.deleted_at,
    ).slice(0, limit)
  }

  /**
   * Finds every active requirement of a unit and shift.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - The unit.
   * @param shiftId - The shift.
   * @returns The requirements.
   */
  async findActiveByUnitAndShift(
    tenantId: string,
    unitId: string,
    shiftId: string,
  ): Promise<CoverageRequirement[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.shift_definition_id === shiftId &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory `RosterRepository` for tests. It applies the unique index of the Mongo collection:
 * one roster per unit and start date.
 */
export class InMemoryRosters
  extends InMemoryRepository<Roster>
  implements RosterRepository
{
  /**
   * Finds `published` rosters of every tenant that end on or after a date, in identifier order,
   * after a cursor.
   *
   * @param date - Local date.
   * @param limit - Largest number of records.
   * @param afterId - Last roster of the previous page.
   * @returns The rosters.
   */
  async findPublishedEndingOnOrAfter(
    date: string,
    limit: number,
    afterId?: string,
  ): Promise<Roster[]> {
    return [...this.items.values()]
      .filter(
        (roster) =>
          !roster.deleted_at &&
          roster.status === 'published' &&
          roster.period.end >= date &&
          (afterId === undefined || roster.id > afterId),
      )
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, limit)
  }

  /**
   * Creates a roster, refusing a second one of the unit with the same start date.
   *
   * @param entity - Roster data.
   * @param id - Optional identifier.
   * @returns The stored roster.
   */
  override async create(
    entity: NewEntity<Roster>,
    id?: string,
  ): Promise<Roster> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.unit_id === entity.unit_id &&
        item.period.start === entity.period.start,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate roster', {
        operation: 'RosterRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds rosters, latest period first, then by unit.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The rosters.
   */
  async findByFilter(
    tenantId: string,
    query: RosterQuery = {},
  ): Promise<Roster[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.unitId || item.unit_id === query.unitId) &&
        (!query.facilityId || item.facility_id === query.facilityId) &&
        (!query.status || item.status === query.status) &&
        (!query.open || item.status !== 'closed') &&
        (!query.to || item.period.start <= query.to) &&
        (!query.from || item.period.end >= query.from),
    )
      .sort(
        (left, right) =>
          right.period.start.localeCompare(left.period.start) ||
          left.unit_id.localeCompare(right.unit_id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the roster of a unit that starts on a date.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - The unit.
   * @param start - First day of the period.
   * @returns The roster, or `null`.
   */
  async findByUnitAndStart(
    tenantId: string,
    unitId: string,
    start: string,
  ): Promise<Roster | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.period.start === start &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the rosters of a unit whose period shares a day with a range.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - The unit.
   * @param start - First day of the range.
   * @param end - Last day of the range.
   * @returns The overlapping rosters.
   */
  async findOverlapping(
    tenantId: string,
    unitId: string,
    start: string,
    end: string,
  ): Promise<Roster[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.period.start <= end &&
        item.period.end >= start &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory `RosterAssignmentRepository` for tests. The Mongo collection has no unique index; the
 * rule of one planned assignment per employee, roster and date is the service's (HR plan 5.5 RA9).
 */
export class InMemoryRosterAssignments
  extends InMemoryRepository<RosterAssignment>
  implements RosterAssignmentRepository
{
  /**
   * Finds the assignments of a roster, ordered by date, then by employee.
   *
   * @param tenantId - Tenant to search in.
   * @param rosterId - The roster.
   * @param query - Optional filters and paging.
   * @returns The assignments.
   */
  async findByRoster(
    tenantId: string,
    rosterId: string,
    query: AssignmentQuery = {},
  ): Promise<RosterAssignment[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.roster_id === rosterId &&
        !item.deleted_at &&
        (!query.employeeId || item.employee_id === query.employeeId) &&
        (!query.status || item.status === query.status) &&
        (!query.date || item.date === query.date) &&
        (!query.from || item.date >= query.from) &&
        (!query.to || item.date <= query.to),
    )
      .sort(
        (left, right) =>
          left.date.localeCompare(right.date) ||
          left.employee_id.localeCompare(right.employee_id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Creates many assignments of one roster. Like the Mongo one it refuses an assignment of another
   * roster before writing anything. The fake cannot roll back, so a test of atomicity checks the
   * refusal, not a failure in the middle.
   *
   * @param rosterId - The roster every assignment belongs to.
   * @param assignments - The assignments to store.
   * @returns The stored assignments, in the order given.
   */
  async createMany(
    rosterId: string,
    assignments: NewEntity<RosterAssignment>[],
  ): Promise<RosterAssignment[]> {
    if (assignments.some((item) => item.roster_id !== rosterId)) {
      throw new RepositoryValidationError(
        'RosterAssignmentRepository.createMany: an assignment belongs to another roster',
        { operation: 'RosterAssignmentRepository.createMany' },
      )
    }
    const stored: RosterAssignment[] = []
    for (const assignment of assignments) {
      stored.push(await this.create(assignment))
    }
    return stored
  }

  /**
   * Finds the planned assignments of an employee dated after a date.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param date - The last day that is kept.
   * @returns The planned assignments.
   */
  async findPlannedByEmployeeAfter(
    tenantId: string,
    employeeId: string,
    date: string,
  ): Promise<RosterAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.status === 'planned' &&
        item.date > date &&
        !item.deleted_at,
    ).sort((left, right) => left.date.localeCompare(right.date))
  }

  /**
   * Cancels assignments because an approved leave takes their days.
   *
   * @param tenantId - Tenant of the caller.
   * @param items - The assignments and the revision each carries.
   * @param leaveRequestId - The leave request.
   * @returns The cancelled assignments.
   */
  cancelForLeave(
    tenantId: string,
    items: { id: string; revision: number }[],
    leaveRequestId: string,
  ): Promise<RosterAssignment[]> {
    return this.cancelAll(tenantId, items, 'leave', leaveRequestId)
  }

  /**
   * Cancels assignments because a separation closes the days after the last working day.
   *
   * @param tenantId - Tenant of the caller.
   * @param items - The assignments and the revision each carries.
   * @param separationId - The separation.
   * @returns The cancelled assignments.
   */
  cancelForSeparation(
    tenantId: string,
    items: { id: string; revision: number }[],
    separationId: string,
  ): Promise<RosterAssignment[]> {
    return this.cancelAll(tenantId, items, 'separation', separationId)
  }

  /**
   * Cancels assignments, one by one.
   *
   * @param tenantId - Tenant of the caller.
   * @param items - The assignments and the revision each carries.
   * @param kind - What cancels them; also the change reason.
   * @param refId - The leave request or separation.
   * @returns The cancelled assignments.
   */
  private async cancelAll(
    tenantId: string,
    items: { id: string; revision: number }[],
    kind: 'leave' | 'separation',
    refId: string,
  ): Promise<RosterAssignment[]> {
    const cancelled: RosterAssignment[] = []
    for (const item of items) {
      const current = await this.findOne(item.id)
      if (!current || current.tenant_id !== tenantId) {
        throw new RepositoryNotFoundError(`assignment ${item.id} not found`, {
          operation: `RosterAssignmentRepository.cancelFor${kind === 'leave' ? 'Leave' : 'Separation'}`,
        })
      }
      cancelled.push(
        await this.update(item.id, {
          status: 'cancelled',
          cancellation: { kind, ref_id: refId },
          change_reason: kind,
          revision: item.revision,
        }),
      )
    }
    return cancelled
  }

  /**
   * Finds the planned assignments of an employee on dates in a range, in every roster and unit.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param from - First date of the range.
   * @param to - Last date of the range.
   * @returns The planned assignments.
   */
  async findPlannedByEmployeeBetween(
    tenantId: string,
    employeeId: string,
    from: string,
    to: string,
  ): Promise<RosterAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.status === 'planned' &&
        item.date >= from &&
        item.date <= to &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the planned assignment of an employee on a date in a roster.
   *
   * @param tenantId - Tenant to search in.
   * @param rosterId - The roster.
   * @param employeeId - The employee.
   * @param date - The date.
   * @returns The assignment, or `null`.
   */
  async findPlannedByEmployeeAndDate(
    tenantId: string,
    rosterId: string,
    employeeId: string,
    date: string,
  ): Promise<RosterAssignment | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.roster_id === rosterId &&
        item.employee_id === employeeId &&
        item.date === date &&
        item.status === 'planned' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the planned assignments of a unit that are on duty at an instant.
   *
   * @param tenantId - Tenant to search in.
   * @param unitId - The unit.
   * @param at - The instant.
   * @returns The assignments on duty.
   */
  async findOnDuty(
    tenantId: string,
    unitId: string,
    at: Date,
  ): Promise<RosterAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.unit_id === unitId &&
        item.status === 'planned' &&
        !item.is_flagged &&
        item.starts_at !== null &&
        item.ends_at !== null &&
        item.starts_at.getTime() <= at.getTime() &&
        item.ends_at.getTime() > at.getTime() &&
        !item.deleted_at,
    ).sort(
      (left, right) =>
        (left.starts_at?.getTime() ?? 0) - (right.starts_at?.getTime() ?? 0) ||
        left.employee_id.localeCompare(right.employee_id),
    )
  }

  /**
   * Finds planned assignments of a shift in some rosters.
   *
   * @param tenantId - Tenant to search in.
   * @param shiftId - The shift definition.
   * @param rosterIds - The rosters to look in.
   * @param limit - Most assignments to return.
   * @returns The planned assignments of the shift.
   */
  async findPlannedByShiftInRosters(
    tenantId: string,
    shiftId: string,
    rosterIds: string[],
    limit: number,
  ): Promise<RosterAssignment[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.shift.definition_id === shiftId &&
        rosterIds.includes(item.roster_id) &&
        item.status === 'planned' &&
        !item.deleted_at,
    ).slice(0, limit)
  }
}

/**
 * In-memory `ShiftSwapRequestRepository` for tests. The Mongo collection has no unique index; the
 * rule of one open request per assignment is the service's (HR plan 5.7 SW6).
 */
export class InMemoryShiftSwapRequests
  extends InMemoryRepository<ShiftSwapRequest>
  implements ShiftSwapRequestRepository
{
  /**
   * Finds requests, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The requests.
   */
  async findByFilter(
    tenantId: string,
    query: SwapQuery = {},
  ): Promise<ShiftSwapRequest[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.unitId || item.unit_id === query.unitId) &&
        (!query.rosterId || item.roster_id === query.rosterId) &&
        (!query.status || item.status === query.status) &&
        (!query.employeeId ||
          item.requester.employee_id === query.employeeId ||
          item.counterpart?.employee_id === query.employeeId),
    )
      .sort(
        (left, right) =>
          (right.created_at?.getTime() ?? 0) -
            (left.created_at?.getTime() ?? 0) ||
          right.id.localeCompare(left.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the open requests that name any of the assignments.
   *
   * @param tenantId - Tenant to search in.
   * @param assignmentIds - The assignments.
   * @returns The open requests.
   */
  async findOpenByAssignments(
    tenantId: string,
    assignmentIds: string[],
  ): Promise<ShiftSwapRequest[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (item.status === 'requested' ||
          item.status === 'accepted_by_counterpart') &&
        ((item.requester.assignment_id !== null &&
          assignmentIds.includes(item.requester.assignment_id)) ||
          (item.counterpart?.assignment_id != null &&
            assignmentIds.includes(item.counterpart.assignment_id))),
    )
  }
}

/**
 * In-memory `PracticeScheduleRepository` for tests. The Mongo collection has no unique index; the
 * rule that a doctor's sessions never overlap is the service's (HR plan 5.8 PS7).
 */
export class InMemoryPracticeSchedules
  extends InMemoryRepository<PracticeSchedule>
  implements PracticeScheduleRepository
{
  /**
   * Finds schedules, ordered by polyclinic, weekday and start time.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The schedules.
   */
  async findByFilter(
    tenantId: string,
    query: PracticeScheduleQuery = {},
  ): Promise<PracticeSchedule[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.unitId || item.unit_id === query.unitId) &&
        (!query.employeeId || item.employee_id === query.employeeId) &&
        (!query.status || item.status === query.status),
    )
      .sort(
        (left, right) =>
          left.unit_id.localeCompare(right.unit_id) ||
          left.day_of_week - right.day_of_week ||
          left.start_time.localeCompare(right.start_time) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the schedules of a weekday whose period covers a date.
   *
   * @param tenantId - Tenant to search in.
   * @param dayOfWeek - ISO weekday of the date.
   * @param date - The local date.
   * @param query - Optional filters and paging.
   * @returns The schedules.
   */
  async findOnDate(
    tenantId: string,
    dayOfWeek: number,
    date: string,
    query: PracticeScheduleOnDateQuery = {},
  ): Promise<PracticeSchedule[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.day_of_week === dayOfWeek &&
        item.period.start <= date &&
        (item.period.end === null || item.period.end >= date) &&
        (!query.unitId || item.unit_id === query.unitId) &&
        (!query.employeeId || item.employee_id === query.employeeId),
    )
      .sort(
        (left, right) =>
          left.unit_id.localeCompare(right.unit_id) ||
          left.start_time.localeCompare(right.start_time) ||
          left.employee_id.localeCompare(right.employee_id) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds every schedule of a doctor on a weekday.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The doctor.
   * @param dayOfWeek - ISO weekday.
   * @returns The schedules.
   */
  async findByEmployeeAndDay(
    tenantId: string,
    employeeId: string,
    dayOfWeek: number,
  ): Promise<PracticeSchedule[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.employee_id === employeeId &&
        item.day_of_week === dayOfWeek,
    )
  }

  /**
   * Finds the schedules of a doctor whose validity runs past a date.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The doctor.
   * @param date - The last day that is kept.
   * @returns The schedules.
   */
  async findByEmployeeRunningAfter(
    tenantId: string,
    employeeId: string,
    date: string,
  ): Promise<PracticeSchedule[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.employee_id === employeeId &&
        (item.period.end === null || item.period.end > date),
    )
  }

  /**
   * Finds the schedules of a doctor whose validity overlaps a range.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The doctor.
   * @param start - First date of the range.
   * @param end - Last date of the range.
   * @returns The schedules.
   */
  async findByEmployeeCovering(
    tenantId: string,
    employeeId: string,
    start: string,
    end: string,
  ): Promise<PracticeSchedule[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.employee_id === employeeId &&
        item.period.start <= end &&
        (item.period.end === null || item.period.end >= start),
    )
  }
}

/**
 * In-memory `PracticeScheduleExceptionRepository` for tests. The Mongo collection has a unique
 * index per schedule and date that ignores undone (soft-deleted) records; the rule is the
 * service's here (HR plan 5.8 PS9).
 */
export class InMemoryPracticeScheduleExceptions
  extends InMemoryRepository<PracticeScheduleException>
  implements PracticeScheduleExceptionRepository
{
  /**
   * Finds the exceptions of a doctor that move a session onto a date after a given one.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The doctor.
   * @param date - The last day that is kept.
   * @returns The exceptions in force.
   */
  async findMovedAfterByEmployee(
    tenantId: string,
    employeeId: string,
    date: string,
  ): Promise<PracticeScheduleException[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        item.kind === 'moved' &&
        item.moved_to !== null &&
        item.moved_to.date > date,
    )
  }

  /**
   * Finds the exceptions an approved leave made.
   *
   * @param tenantId - Tenant to search in.
   * @param leaveRequestId - The leave request.
   * @returns The exceptions in force.
   */
  async findByLeave(
    tenantId: string,
    leaveRequestId: string,
  ): Promise<PracticeScheduleException[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.source.kind === 'leave' &&
        item.source.ref_id === leaveRequestId,
    )
  }

  /**
   * Finds the exception of a schedule on a date, if one is in force.
   *
   * @param tenantId - Tenant to search in.
   * @param scheduleId - The schedule.
   * @param date - The date of the session.
   * @returns The exception, or `null`.
   */
  async findByScheduleAndDate(
    tenantId: string,
    scheduleId: string,
    date: string,
  ): Promise<PracticeScheduleException | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.schedule_id === scheduleId &&
        item.date === date &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the exceptions in force on a date for some schedules.
   *
   * @param tenantId - Tenant to search in.
   * @param scheduleIds - The schedules.
   * @param date - The date of the sessions.
   * @returns The exceptions.
   */
  async findBySchedulesAndDate(
    tenantId: string,
    scheduleIds: string[],
    date: string,
  ): Promise<PracticeScheduleException[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        scheduleIds.includes(item.schedule_id) &&
        item.date === date &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the sessions moved onto a date.
   *
   * @param tenantId - Tenant to search in.
   * @param date - The new date.
   * @param query - Optional filters and a limit.
   * @returns The moved exceptions.
   */
  async findMovedTo(
    tenantId: string,
    date: string,
    query: MovedToQuery = {},
  ): Promise<PracticeScheduleException[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.kind === 'moved' &&
        item.moved_to?.date === date &&
        !item.deleted_at &&
        (!query.unitId || item.unit_id === query.unitId) &&
        (!query.employeeId || item.employee_id === query.employeeId),
    )
      .sort(
        (left, right) =>
          left.unit_id.localeCompare(right.unit_id) ||
          (left.moved_to?.start_time ?? '').localeCompare(
            right.moved_to?.start_time ?? '',
          ) ||
          left.employee_id.localeCompare(right.employee_id) ||
          left.id.localeCompare(right.id),
      )
      .slice(0, query.limit ?? 10)
  }

  /**
   * Finds the exceptions of a doctor that touch a date.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The doctor.
   * @param date - The date.
   * @returns The exceptions.
   */
  async findByEmployeeAndDate(
    tenantId: string,
    employeeId: string,
    date: string,
  ): Promise<PracticeScheduleException[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        (item.date === date || item.moved_to?.date === date),
    )
  }
}

/**
 * In-memory `LeavePolicyRepository` for tests. It applies the unique index of the Mongo collection:
 * one version of a leave type per start date.
 */
export class InMemoryLeavePolicies
  extends InMemoryRepository<LeavePolicy>
  implements LeavePolicyRepository
{
  /**
   * Creates a policy version, refusing a second one with the same leave type and start date.
   *
   * @param entity - Policy data.
   * @param id - Optional identifier.
   * @returns The stored policy.
   */
  override async create(
    entity: NewEntity<LeavePolicy>,
    id?: string,
  ): Promise<LeavePolicy> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.leave_type.system === entity.leave_type.system &&
        item.leave_type.code === entity.leave_type.code &&
        item.effective_from === entity.effective_from,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate leave policy version', {
        operation: 'LeavePolicyRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds policy versions, ordered by leave type code and then `effective_from`, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The policy versions.
   */
  async findByFilter(
    tenantId: string,
    query: LeavePolicyQuery = {},
  ): Promise<LeavePolicy[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.leaveTypeSystem ||
          item.leave_type.system === query.leaveTypeSystem) &&
        (!query.leaveTypeCode || item.leave_type.code === query.leaveTypeCode),
    )
      .sort(
        (left, right) =>
          left.leave_type.code.localeCompare(right.leave_type.code) ||
          right.effective_from.localeCompare(left.effective_from),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the version of a leave type in force on a date.
   *
   * @param tenantId - Tenant to search in.
   * @param leaveType - The leave type.
   * @param date - Local date.
   * @returns The version, or `null`.
   */
  async findInForce(
    tenantId: string,
    leaveType: Coding,
    date: string,
  ): Promise<LeavePolicy | null> {
    return (
      this.filter(
        (item) =>
          item.tenant_id === tenantId &&
          !item.deleted_at &&
          item.leave_type.system === leaveType.system &&
          item.leave_type.code === leaveType.code &&
          item.effective_from <= date,
      ).sort((left, right) =>
        right.effective_from.localeCompare(left.effective_from),
      )[0] ?? null
    )
  }

  /**
   * Finds the version of a leave type that starts on a date.
   *
   * @param tenantId - Tenant to search in.
   * @param leaveType - The leave type.
   * @param effectiveFrom - Local date the version starts.
   * @returns The version, or `null`.
   */
  async findByTypeAndDate(
    tenantId: string,
    leaveType: Coding,
    effectiveFrom: string,
  ): Promise<LeavePolicy | null> {
    return (
      this.filter(
        (item) =>
          item.tenant_id === tenantId &&
          !item.deleted_at &&
          item.leave_type.system === leaveType.system &&
          item.leave_type.code === leaveType.code &&
          item.effective_from === effectiveFrom,
      )[0] ?? null
    )
  }
}

/**
 * In-memory `LeaveLedgerRepository` for tests. It follows the Mongo collection: append-only
 * (update, delete and soft delete reject) and a `dedupe_key` is unique per tenant.
 */
export class InMemoryLeaveLedger
  extends InMemoryRepository<LeaveLedgerEntry>
  implements LeaveLedgerRepository
{
  /**
   * Appends an entry, refusing a `dedupe_key` that the tenant already used.
   *
   * @param entry - Entry data.
   * @returns The stored entry.
   */
  async append(entry: NewEntity<LeaveLedgerEntry>): Promise<LeaveLedgerEntry> {
    return this.create(entry)
  }

  /**
   * Creates an entry, refusing a `dedupe_key` that the tenant already used.
   *
   * @param entity - Entry data.
   * @param id - Optional identifier.
   * @returns The stored entry.
   */
  override async create(
    entity: NewEntity<LeaveLedgerEntry>,
    id?: string,
  ): Promise<LeaveLedgerEntry> {
    if (
      entity.dedupe_key !== null &&
      this.find(
        (item) =>
          item.tenant_id === entity.tenant_id &&
          item.dedupe_key === entity.dedupe_key,
      )
    ) {
      throw new RepositoryConflictError('duplicate ledger key', {
        operation: 'LeaveLedgerRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Rejects: ledger entries are never edited (`HR-LEV-030`).
   *
   * @returns Never resolves.
   */
  override async update(): Promise<LeaveLedgerEntry> {
    throw new RepositoryError('The leave ledger is append-only.', {
      operation: 'LeaveLedgerRepository.update',
    })
  }

  /**
   * Rejects: ledger entries are never deleted (`HR-LEV-030`).
   *
   * @returns Never resolves.
   */
  override async delete(): Promise<void> {
    throw new RepositoryError('The leave ledger is append-only.', {
      operation: 'LeaveLedgerRepository.delete',
    })
  }

  /**
   * Rejects: ledger entries are never deleted (`HR-LEV-030`).
   *
   * @returns Never resolves.
   */
  override async deleteSoft(): Promise<void> {
    throw new RepositoryError('The leave ledger is append-only.', {
      operation: 'LeaveLedgerRepository.deleteSoft',
    })
  }

  /**
   * Finds the entries a leave request posted.
   *
   * @param tenantId - Tenant to search in.
   * @param requestId - The leave request.
   * @returns The entries, oldest first.
   */
  async findByRequest(
    tenantId: string,
    requestId: string,
  ): Promise<LeaveLedgerEntry[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.source.kind === 'request' &&
        item.source.ref_id === requestId,
    )
  }

  /**
   * Finds grants whose period ended in a window, in identifier order, after a cursor.
   *
   * @param from - First day of the window.
   * @param to - Last day of the window.
   * @param afterId - Cursor, or `null`.
   * @param limit - Largest number of records.
   * @returns The entries.
   */
  async findGrantsEndedBetween(
    from: string,
    to: string,
    afterId: string | null,
    limit: number,
  ): Promise<LeaveLedgerEntry[]> {
    return this.filter(
      (item) =>
        item.kind === 'grant' &&
        !item.deleted_at &&
        item.period.end >= from &&
        item.period.end <= to &&
        (afterId === null || item.id > afterId),
    )
      .sort((left, right) => left.id.localeCompare(right.id))
      .slice(0, limit)
  }

  /**
   * Finds carry-over entries that expire in a window, in identifier order, after a cursor.
   *
   * @param from - First day of the window.
   * @param to - Last day of the window.
   * @param afterId - Cursor, or `null`.
   * @param limit - Largest number of records.
   * @returns The entries.
   */
  async findCarryOversExpiringBetween(
    from: string,
    to: string,
    afterId: string | null,
    limit: number,
  ): Promise<LeaveLedgerEntry[]> {
    return this.filter(
      (item) =>
        item.kind === 'carry_over' &&
        !item.deleted_at &&
        item.expires_on !== null &&
        item.expires_on >= from &&
        item.expires_on <= to &&
        (afterId === null || item.id > afterId),
    )
      .sort((left, right) => left.id.localeCompare(right.id))
      .slice(0, limit)
  }

  /**
   * Finds an employee's entries, oldest first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param query - Optional filters and paging.
   * @returns The entries.
   */
  async findByEmployee(
    tenantId: string,
    employeeId: string,
    query: LeaveLedgerQuery = {},
  ): Promise<LeaveLedgerEntry[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        (!query.leaveTypeSystem ||
          item.leave_type.system === query.leaveTypeSystem) &&
        (!query.leaveTypeCode || item.leave_type.code === query.leaveTypeCode) &&
        (!query.periodStart || item.period.start === query.periodStart),
    )
      .sort(
        (left, right) =>
          (left.created_at?.getTime() ?? 0) - (right.created_at?.getTime() ?? 0),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds every entry of one employee, leave type and entitlement period.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param leaveType - The leave type.
   * @param periodStart - First day of the entitlement period.
   * @returns The entries.
   */
  async findByEmployeeTypeAndPeriod(
    tenantId: string,
    employeeId: string,
    leaveType: Coding,
    periodStart: string,
  ): Promise<LeaveLedgerEntry[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        item.leave_type.system === leaveType.system &&
        item.leave_type.code === leaveType.code &&
        item.period.start === periodStart,
    ).sort(
      (left, right) =>
        (left.created_at?.getTime() ?? 0) - (right.created_at?.getTime() ?? 0),
    )
  }
}

/**
 * Fields of a leave request the services may change; the Mongo repository ignores the rest, and so
 * does this fake.
 */
const LEAVE_REQUEST_UPDATABLE = [
  'status',
  'status_since',
  'days',
  'total_days',
  'period',
  'half_days',
  'leave_type',
  'policy_id',
  'rules',
  'entitlement_period',
  'replacement',
  'decisions',
  'deciders',
  'proof_due_on',
  'proof_received',
  'cover',
] as const

/**
 * In-memory `LeaveRequestRepository` for tests. Like the Mongo collection, nothing is deleted and
 * only the updatable fields change.
 */
export class InMemoryLeaveRequests
  extends InMemoryRepository<LeaveRequest>
  implements LeaveRequestRepository
{
  /**
   * Updates the updatable fields of a request.
   *
   * @param id - Request identifier.
   * @param changes - Fields to change; fields that are not updatable are ignored.
   * @param options - Optional concurrency check.
   * @returns The updated request.
   */
  override async update(
    id: string,
    changes: EntityChanges<LeaveRequest>,
    options?: UpdateOptions,
  ): Promise<LeaveRequest> {
    const allowed = Object.fromEntries(
      Object.entries(changes).filter(([field]) =>
        (LEAVE_REQUEST_UPDATABLE as readonly string[]).includes(field),
      ),
    ) as EntityChanges<LeaveRequest>
    return super.update(id, allowed, options)
  }

  /**
   * Rejects: requests are never deleted (`HR-LEV-040`).
   *
   * @returns Never resolves.
   */
  override async delete(): Promise<void> {
    throw new RepositoryError('Leave requests are never deleted.', {
      operation: 'LeaveRequestRepository.delete',
    })
  }

  /**
   * Rejects: requests are never deleted (`HR-LEV-040`).
   *
   * @returns Never resolves.
   */
  override async deleteSoft(): Promise<void> {
    throw new RepositoryError('Leave requests are never deleted.', {
      operation: 'LeaveRequestRepository.deleteSoft',
    })
  }

  /**
   * Finds requests, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The requests.
   */
  async findByFilter(
    tenantId: string,
    query: LeaveRequestQuery = {},
  ): Promise<LeaveRequest[]> {
    const offset = query.offset ?? 0
    return this.latestFirst(
      this.filter(
        (item) =>
          item.tenant_id === tenantId &&
          !item.deleted_at &&
          (!query.employeeId || item.employee_id === query.employeeId) &&
          (!query.unitId || item.unit_id === query.unitId) &&
          (!query.status || item.status === query.status) &&
          (!query.to || item.period.start <= query.to) &&
          (!query.from || item.period.end >= query.from) &&
          (!query.proofOverdueBefore ||
            (!item.proof_received &&
              item.proof_due_on !== null &&
              item.proof_due_on < query.proofOverdueBefore)),
      ),
    ).slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds the requests of an employee that share a date with a range.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param start - First date of the range.
   * @param end - Last date of the range.
   * @param statuses - Only requests in these statuses.
   * @returns The requests.
   */
  async findOverlapping(
    tenantId: string,
    employeeId: string,
    start: string,
    end: string,
    statuses: LeaveRequestStatus[],
  ): Promise<LeaveRequest[]> {
    return this.latestFirst(
      this.filter(
        (item) =>
          item.tenant_id === tenantId &&
          item.employee_id === employeeId &&
          !item.deleted_at &&
          statuses.includes(item.status) &&
          item.period.start <= end &&
          item.period.end >= start,
      ),
    )
  }

  /**
   * Finds the open requests of an employee whose period ends after a date.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param date - The last day that is kept.
   * @returns The requests.
   */
  async findOpenByEmployeeEndingAfter(
    tenantId: string,
    employeeId: string,
    date: string,
  ): Promise<LeaveRequest[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        ['requested', 'head_approved', 'approved'].includes(item.status) &&
        item.period.end > date,
    )
  }

  /**
   * Finds the approved requests of an employee whose period holds a date.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param date - The local date.
   * @returns The requests.
   */
  async findApprovedCovering(
    tenantId: string,
    employeeId: string,
    date: string,
  ): Promise<LeaveRequest[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        !item.deleted_at &&
        item.status === 'approved' &&
        item.period.start <= date &&
        item.period.end >= date,
    )
  }

  /**
   * Tells whether any request was made under a policy version.
   *
   * @param tenantId - Tenant to search in.
   * @param policyId - The policy version.
   * @returns True when a request has this `policy_id`.
   */
  async findAnyByPolicy(tenantId: string, policyId: string): Promise<boolean> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        item.policy_id === policyId,
    ).length > 0
  }

  /**
   * Finds the requests that wait for a decision for an employee, leave type and entitlement period.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param leaveType - The leave type.
   * @param periodStart - First day of the entitlement period.
   * @returns The requests.
   */
  async findPendingByEmployeeTypeAndPeriod(
    tenantId: string,
    employeeId: string,
    leaveType: Coding,
    periodStart: string,
  ): Promise<LeaveRequest[]> {
    return this.latestFirst(
      this.filter(
        (item) =>
          item.tenant_id === tenantId &&
          item.employee_id === employeeId &&
          !item.deleted_at &&
          item.leave_type.system === leaveType.system &&
          item.leave_type.code === leaveType.code &&
          item.entitlement_period?.start === periodStart &&
          (item.status === 'requested' || item.status === 'head_approved'),
      ),
    )
  }

  /**
   * Finds the requests that wait for a decision of the given people, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param waiting - The units whose Head is asking and whether HR Manager is.
   * @param limit - Page size.
   * @param offset - Items to skip.
   * @returns The requests.
   */
  async findWaiting(
    tenantId: string,
    waiting: WaitingFor,
    limit: number,
    offset: number,
  ): Promise<LeaveRequest[]> {
    return this.latestFirst(
      this.filter((item) => {
        if (item.tenant_id !== tenantId || item.deleted_at) {
          return false
        }
        const first = item.deciders.first
        const forHead =
          item.status === 'requested' &&
          (first.kind === 'unit_head' || first.kind === 'parent_head') &&
          first.unit_id !== null &&
          waiting.unitIds.includes(first.unit_id)
        const forHr =
          waiting.hr &&
          ((item.status === 'requested' && first.kind === 'hr_manager') ||
            item.status === 'head_approved')
        return forHead || forHr
      }),
    ).slice(offset, offset + limit)
  }

  /**
   * Sorts requests latest first, by creation time and then identifier.
   *
   * @param items - The requests.
   * @returns The same requests, sorted.
   */
  private latestFirst(items: LeaveRequest[]): LeaveRequest[] {
    return items.sort(
      (left, right) =>
        (right.created_at?.getTime() ?? 0) - (left.created_at?.getTime() ?? 0) ||
        right.id.localeCompare(left.id),
    )
  }
}

/**
 * In-memory `LeaveRequestDetailRepository` for tests. Like the Mongo collection, there is one
 * detail per request, nothing is deleted and only the proof can change.
 */
export class InMemoryLeaveRequestDetails
  extends InMemoryRepository<LeaveRequestDetail>
  implements LeaveRequestDetailRepository
{
  /**
   * Creates a detail, refusing a second one for the same request.
   *
   * @param entity - Detail data.
   * @param id - Optional identifier.
   * @returns The stored detail.
   */
  override async create(
    entity: NewEntity<LeaveRequestDetail>,
    id?: string,
  ): Promise<LeaveRequestDetail> {
    if (
      this.find(
        (item) =>
          item.tenant_id === entity.tenant_id &&
          item.request_id === entity.request_id,
      )
    ) {
      throw new RepositoryConflictError('duplicate leave request detail', {
        operation: 'LeaveRequestDetailRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Updates the proof of a detail; other fields are ignored.
   *
   * @param id - Detail identifier.
   * @param changes - Fields to change.
   * @param options - Optional concurrency check.
   * @returns The updated detail.
   */
  override async update(
    id: string,
    changes: EntityChanges<LeaveRequestDetail>,
    options?: UpdateOptions,
  ): Promise<LeaveRequestDetail> {
    return super.update(id, { proof: changes.proof }, options)
  }

  /**
   * Rejects: details are never deleted.
   *
   * @returns Never resolves.
   */
  override async delete(): Promise<void> {
    throw new RepositoryError('Leave request details are never deleted.', {
      operation: 'LeaveRequestDetailRepository.delete',
    })
  }

  /**
   * Rejects: details are never deleted.
   *
   * @returns Never resolves.
   */
  override async deleteSoft(): Promise<void> {
    throw new RepositoryError('Leave request details are never deleted.', {
      operation: 'LeaveRequestDetailRepository.deleteSoft',
    })
  }

  /**
   * Finds the detail of a request.
   *
   * @param tenantId - Tenant to search in.
   * @param requestId - The request.
   * @returns The detail, or `null`.
   */
  async findByRequest(
    tenantId: string,
    requestId: string,
  ): Promise<LeaveRequestDetail | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.request_id === requestId &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory `SeparationRepository` for tests. Like the Mongo collection, one separation that is not
 * cancelled per employee (`HR-SEP-001`) and nothing is deleted.
 */
export class InMemorySeparations
  extends InMemoryRepository<Separation>
  implements SeparationRepository
{
  /**
   * Creates a separation, refusing a second one that is not cancelled for the employee.
   *
   * @param entity - Separation data.
   * @param id - Optional identifier.
   * @returns The stored separation.
   */
  override async create(
    entity: NewEntity<Separation>,
    id?: string,
  ): Promise<Separation> {
    if (
      entity.status !== 'cancelled' &&
      this.find(
        (item) =>
          item.tenant_id === entity.tenant_id &&
          item.employee_id === entity.employee_id &&
          item.status !== 'cancelled' &&
          !item.deleted_at,
      )
    ) {
      throw new RepositoryConflictError('duplicate separation', {
        operation: 'SeparationRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Rejects: separations are never deleted.
   *
   * @returns Never resolves.
   */
  override async delete(): Promise<void> {
    throw new RepositoryError('Separations are never deleted.', {
      operation: 'SeparationRepository.delete',
    })
  }

  /**
   * Rejects: separations are never deleted.
   *
   * @returns Never resolves.
   */
  override async deleteSoft(): Promise<void> {
    throw new RepositoryError('Separations are never deleted.', {
      operation: 'SeparationRepository.deleteSoft',
    })
  }

  /**
   * Finds separations, by last working day, latest first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The separations.
   */
  async findByFilter(
    tenantId: string,
    query: SeparationQuery = {},
  ): Promise<Separation[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.status || item.status === query.status) &&
        (!query.typeCode || item.type.code === query.typeCode) &&
        (!query.facilityId || item.facility_id === query.facilityId) &&
        (!query.employeeIds || query.employeeIds.includes(item.employee_id)) &&
        (!query.from || item.last_working_day >= query.from) &&
        (!query.to || item.last_working_day <= query.to),
    )
      .sort(
        (left, right) =>
          right.last_working_day.localeCompare(left.last_working_day) ||
          right.id.localeCompare(left.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Finds planned separations of every tenant whose last working day is before a date.
   *
   * @param date - Local date.
   * @param afterId - Cursor, or `null`.
   * @param limit - Largest number of records.
   * @returns The separations.
   */
  async findPlannedEndedBefore(
    date: string,
    afterId: string | null,
    limit: number,
  ): Promise<Separation[]> {
    return this.filter(
      (item) =>
        item.status === 'planned' &&
        !item.deleted_at &&
        item.last_working_day < date &&
        (afterId === null || item.id > afterId),
    )
      .sort((left, right) => left.id.localeCompare(right.id))
      .slice(0, limit)
  }

  /**
   * Finds the separation of an employee that is not cancelled.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @returns The separation, or `null`.
   */
  async findOpenByEmployee(
    tenantId: string,
    employeeId: string,
  ): Promise<Separation | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.status !== 'cancelled' &&
        !item.deleted_at,
    )
  }
}

/**
 * In-memory `SeparationDetailRepository` for tests: one detail per separation, nothing deleted,
 * only the reason can change.
 */
export class InMemorySeparationDetails
  extends InMemoryRepository<SeparationDetail>
  implements SeparationDetailRepository
{
  /**
   * Creates a detail, refusing a second one for the same separation.
   *
   * @param entity - Detail data.
   * @param id - Optional identifier.
   * @returns The stored detail.
   */
  override async create(
    entity: NewEntity<SeparationDetail>,
    id?: string,
  ): Promise<SeparationDetail> {
    if (
      this.find(
        (item) =>
          item.tenant_id === entity.tenant_id &&
          item.separation_id === entity.separation_id,
      )
    ) {
      throw new RepositoryConflictError('duplicate separation detail', {
        operation: 'SeparationDetailRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Updates the reason of a detail; other fields are ignored.
   *
   * @param id - Detail identifier.
   * @param changes - Fields to change.
   * @param options - Optional concurrency check.
   * @returns The updated detail.
   */
  override async update(
    id: string,
    changes: EntityChanges<SeparationDetail>,
    options?: UpdateOptions,
  ): Promise<SeparationDetail> {
    return super.update(id, { reason: changes.reason }, options)
  }

  /**
   * Rejects: details are never deleted.
   *
   * @returns Never resolves.
   */
  override async delete(): Promise<void> {
    throw new RepositoryError('Separation details are never deleted.', {
      operation: 'SeparationDetailRepository.delete',
    })
  }

  /**
   * Rejects: details are never deleted.
   *
   * @returns Never resolves.
   */
  override async deleteSoft(): Promise<void> {
    throw new RepositoryError('Separation details are never deleted.', {
      operation: 'SeparationDetailRepository.deleteSoft',
    })
  }

  /**
   * Finds the detail of a separation.
   *
   * @param tenantId - Tenant to search in.
   * @param separationId - The separation.
   * @returns The detail, or `null`.
   */
  async findBySeparation(
    tenantId: string,
    separationId: string,
  ): Promise<SeparationDetail | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.separation_id === separationId &&
        !item.deleted_at,
    )
  }
}


/**
 * In-memory `AttendanceDeviceRepository` for tests. It applies the unique index of the Mongo
 * collection: one code per facility, retired devices included.
 */
export class InMemoryAttendanceDevices
  extends InMemoryRepository<AttendanceDevice>
  implements AttendanceDeviceRepository
{
  /**
   * Creates a device, refusing a second one with the same code in the facility.
   *
   * @param entity - Device data.
   * @param id - Optional identifier.
   * @returns The stored device.
   */
  override async create(
    entity: NewEntity<AttendanceDevice>,
    id?: string,
  ): Promise<AttendanceDevice> {
    const duplicate = this.find(
      (item) =>
        item.tenant_id === entity.tenant_id &&
        item.facility_id === entity.facility_id &&
        item.code === entity.code,
    )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate device code', {
        operation: 'AttendanceDeviceRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds a device by its code in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param code - Device code.
   * @returns The device, or `null`.
   */
  async findByCode(
    tenantId: string,
    facilityId: string,
    code: string,
  ): Promise<AttendanceDevice | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.code === code &&
        !item.deleted_at,
    )
  }

  /**
   * Finds devices, ordered by facility and code.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The devices.
   */
  async findByFilter(
    tenantId: string,
    query: AttendanceDeviceQuery = {},
  ): Promise<AttendanceDevice[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.facilityId || item.facility_id === query.facilityId) &&
        (!query.status || item.status === query.status) &&
        (!query.kind || item.kind === query.kind),
    )
      .sort(
        (left, right) =>
          left.facility_id.localeCompare(right.facility_id) ||
          left.code.localeCompare(right.code),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `AttendanceEnrolmentRepository` for tests. It applies the partial unique indexes of
 * the Mongo collection: one active enrolment per user number and per employee in a facility.
 */
export class InMemoryAttendanceEnrolments
  extends InMemoryRepository<AttendanceEnrolment>
  implements AttendanceEnrolmentRepository
{
  /**
   * Creates an enrolment, refusing a second active one for the same number or employee.
   *
   * @param entity - Enrolment data.
   * @param id - Optional identifier.
   * @returns The stored enrolment.
   */
  override async create(
    entity: NewEntity<AttendanceEnrolment>,
    id?: string,
  ): Promise<AttendanceEnrolment> {
    const duplicate =
      entity.status === 'active' &&
      this.find(
        (item) =>
          item.tenant_id === entity.tenant_id &&
          item.facility_id === entity.facility_id &&
          item.status === 'active' &&
          (item.user_number === entity.user_number ||
            item.employee_id === entity.employee_id),
      )
    if (duplicate) {
      throw new RepositoryConflictError('duplicate active enrolment', {
        operation: 'AttendanceEnrolmentRepository.write',
      })
    }
    return super.create(entity, id)
  }

  /**
   * Finds the active enrolment that holds a user number in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param facilityId - The facility.
   * @param userNumber - Number on the clocks.
   * @returns The enrolment, or `null`.
   */
  async findActiveByUserNumber(
    tenantId: string,
    facilityId: string,
    userNumber: string,
  ): Promise<AttendanceEnrolment | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.facility_id === facilityId &&
        item.user_number === userNumber &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds the active enrolment of an employee in a facility.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param facilityId - The facility.
   * @returns The enrolment, or `null`.
   */
  async findActiveByEmployee(
    tenantId: string,
    employeeId: string,
    facilityId: string,
  ): Promise<AttendanceEnrolment | null> {
    return this.find(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.facility_id === facilityId &&
        item.status === 'active' &&
        !item.deleted_at,
    )
  }

  /**
   * Finds enrolments, ordered by facility and user number.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The enrolments.
   */
  async findByFilter(
    tenantId: string,
    query: AttendanceEnrolmentQuery = {},
  ): Promise<AttendanceEnrolment[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        !item.deleted_at &&
        (!query.facilityId || item.facility_id === query.facilityId) &&
        (!query.employeeId || item.employee_id === query.employeeId) &&
        (!query.status || item.status === query.status),
    )
      .sort(
        (left, right) =>
          left.facility_id.localeCompare(right.facility_id) ||
          left.user_number.localeCompare(right.user_number) ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }
}

/**
 * In-memory `ClockEventRepository` for tests. It applies the unique index of the Mongo collection:
 * a device event is stored once, whatever the batch it comes in.
 */
export class InMemoryClockEvents
  extends InMemoryRepository<ClockEvent>
  implements ClockEventRepository
{
  /**
   * Stores events, leaving out device events that are already stored and repeats in the batch.
   *
   * @param events - The events to store.
   * @returns The new events and the number of duplicates.
   */
  async appendMany(events: NewEntity<ClockEvent>[]): Promise<AppendResult> {
    const stored: ClockEvent[] = []
    let duplicates = 0
    for (const event of events) {
      const source = event.source
      const repeated =
        source.kind === 'device' &&
        this.find(
          (item) =>
            item.tenant_id === event.tenant_id &&
            item.source.kind === 'device' &&
            item.source.device_id === source.device_id &&
            item.source.device_event_id === source.device_event_id,
        )
      if (repeated) {
        duplicates += 1
        continue
      }
      stored.push(await super.create(event))
    }
    return { stored, duplicates }
  }

  /**
   * Finds the events of an employee in a time window, oldest first.
   *
   * @param tenantId - Tenant to search in.
   * @param employeeId - The employee.
   * @param from - Start of the window, included.
   * @param to - End of the window, excluded.
   * @returns The events.
   */
  async findByEmployeeBetween(
    tenantId: string,
    employeeId: string,
    from: Date,
    to: Date,
  ): Promise<ClockEvent[]> {
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === employeeId &&
        item.at.getTime() >= from.getTime() &&
        item.at.getTime() < to.getTime() &&
        !item.deleted_at,
    ).sort(
      (left, right) =>
        left.at.getTime() - right.at.getTime() || left.id.localeCompare(right.id),
    )
  }

  /**
   * Finds events with no employee, oldest received first.
   *
   * @param tenantId - Tenant to search in.
   * @param query - Optional filters and paging.
   * @returns The unmatched events.
   */
  async findUnmatched(
    tenantId: string,
    query: UnmatchedEventQuery = {},
  ): Promise<ClockEvent[]> {
    const offset = query.offset ?? 0
    return this.filter(
      (item) =>
        item.tenant_id === tenantId &&
        item.employee_id === null &&
        !item.deleted_at &&
        (!query.facilityId || item.facility_id === query.facilityId),
    )
      .sort(
        (left, right) =>
          left.received_at.getTime() - right.received_at.getTime() ||
          left.id.localeCompare(right.id),
      )
      .slice(offset, offset + (query.limit ?? 10))
  }

  /**
   * Sets the employee of an unmatched event.
   *
   * @param id - Event identifier.
   * @param employeeId - The employee.
   * @returns The event after the change.
   */
  async assignEmployee(id: string, employeeId: string): Promise<ClockEvent> {
    const event = await this.findOne(id)
    if (!event) {
      throw new RepositoryNotFoundError('clock event not found', {
        operation: 'ClockEventRepository.assignEmployee',
      })
    }
    if (event.employee_id !== null) {
      throw new RepositoryConflictError('the event already has an employee', {
        operation: 'ClockEventRepository.assignEmployee',
      })
    }
    return this.update(id, { employee_id: employeeId })
  }
}
