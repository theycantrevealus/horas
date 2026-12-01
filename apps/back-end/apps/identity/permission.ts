/**
 * Catalog of permissions, defined in code. A role can only hold permissions listed here;
 * unknown permissions are rejected when a role is written (`account-and-workforce-collections.md` 5.7).
 * Names follow `<module>.<resource>:<action>`.
 */
export const PERMISSIONS = {
  ACCOUNT_READ: 'identity.account:read',
  ACCOUNT_CREATE: 'identity.account:create',
  ACCOUNT_UPDATE: 'identity.account:update',
  ACCOUNT_HOLD: 'identity.account:hold',
  ACCOUNT_RESET_PASSWORD: 'identity.account:reset-password',
  ROLE_READ: 'identity.role:read',
  ROLE_MANAGE: 'identity.role:manage',
  ROLE_BINDING_MANAGE: 'identity.role-binding:manage',
  WORKFORCE_ORGANIZATION_READ: 'workforce.organization:read',
  WORKFORCE_ORGANIZATION_WRITE: 'workforce.organization:write',
  WORKFORCE_FACILITY_READ: 'workforce.facility:read',
  WORKFORCE_FACILITY_WRITE: 'workforce.facility:write',
  WORKFORCE_UNIT_READ: 'workforce.unit:read',
  WORKFORCE_UNIT_WRITE: 'workforce.unit:write',
  WORKFORCE_POSITION_READ: 'workforce.position:read',
  WORKFORCE_POSITION_WRITE: 'workforce.position:write',
  WORKFORCE_EMPLOYEE_READ: 'workforce.employee:read',
  WORKFORCE_EMPLOYEE_WRITE: 'workforce.employee:write',
  WORKFORCE_EMPLOYEE_STATUS: 'workforce.employee:status',
  WORKFORCE_PRIVATE_PROFILE_READ: 'workforce.private-profile:read',
  WORKFORCE_PRIVATE_PROFILE_WRITE: 'workforce.private-profile:write',
  WORKFORCE_PRIVATE_PROFILE_REVEAL: 'workforce.private-profile:reveal',
  WORKFORCE_CONTRACT_READ: 'workforce.contract:read',
  WORKFORCE_CONTRACT_WRITE: 'workforce.contract:write',
  WORKFORCE_CONTRACT_TERMINATE: 'workforce.contract:terminate',
  WORKFORCE_ASSIGNMENT_READ: 'workforce.assignment:read',
  WORKFORCE_ASSIGNMENT_WRITE: 'workforce.assignment:write',
  WORKFORCE_COMMITTEE_MEMBERSHIP_READ: 'workforce.committee-membership:read',
  WORKFORCE_COMMITTEE_MEMBERSHIP_WRITE: 'workforce.committee-membership:write',
  WORKFORCE_LICENSE_READ: 'workforce.license:read',
  WORKFORCE_LICENSE_WRITE: 'workforce.license:write',
  WORKFORCE_LICENSE_VERIFY: 'workforce.license:verify',
  WORKFORCE_CPD_READ: 'workforce.cpd:read',
  WORKFORCE_CPD_WRITE: 'workforce.cpd:write',
  WORKFORCE_CPD_REVIEW: 'workforce.cpd:review',
  WORKFORCE_ELIGIBILITY_READ: 'workforce.eligibility:read',
  WORKFORCE_PRIVILEGE_READ: 'workforce.privilege:read',
  WORKFORCE_PRIVILEGE_WRITE: 'workforce.privilege:write',
  WORKFORCE_CREDENTIAL_APPLICATION_READ: 'workforce.credential-application:read',
  WORKFORCE_CREDENTIAL_APPLICATION_WRITE: 'workforce.credential-application:write',
  WORKFORCE_CREDENTIAL_REVIEW: 'workforce.credential:review',
  WORKFORCE_CREDENTIAL_DECIDE: 'workforce.credential:decide',
  WORKFORCE_CLINICAL_APPOINTMENT_READ: 'workforce.clinical-appointment:read',
  WORKFORCE_PRIVILEGE_GRANT_READ: 'workforce.privilege-grant:read',
  WORKFORCE_SHIFT_DEFINITION_READ: 'workforce.shift-definition:read',
  WORKFORCE_SHIFT_DEFINITION_WRITE: 'workforce.shift-definition:write',
  WORKFORCE_ATTENDANCE_DEVICE_READ: 'workforce.attendance-device:read',
  WORKFORCE_ATTENDANCE_DEVICE_WRITE: 'workforce.attendance-device:write',
  WORKFORCE_ATTENDANCE_INGEST: 'workforce.attendance:ingest',
  WORKFORCE_ATTENDANCE_IMPORT: 'workforce.attendance:import',
  WORKFORCE_ATTENDANCE_READ: 'workforce.attendance:read',
  WORKFORCE_ATTENDANCE_RESOLVE: 'workforce.attendance:resolve',
  WORKFORCE_COVERAGE_REQUIREMENT_READ: 'workforce.coverage-requirement:read',
  WORKFORCE_COVERAGE_REQUIREMENT_WRITE: 'workforce.coverage-requirement:write',
  WORKFORCE_ROSTER_ASSIGNMENT_READ: 'workforce.roster-assignment:read',
  WORKFORCE_ROSTER_ASSIGNMENT_WRITE: 'workforce.roster-assignment:write',
  WORKFORCE_ROSTER_VALIDATE: 'workforce.roster:validate',
  WORKFORCE_ROSTER_OVERRIDE: 'workforce.roster:override',
  WORKFORCE_ROSTER_IMPORT: 'workforce.roster:import',
  WORKFORCE_PRACTICE_SCHEDULE_READ: 'workforce.practice-schedule:read',
  WORKFORCE_PRACTICE_SCHEDULE_WRITE: 'workforce.practice-schedule:write',
  WORKFORCE_SHIFT_SWAP_READ: 'workforce.shift-swap:read',
  WORKFORCE_SHIFT_SWAP_DECIDE: 'workforce.shift-swap:decide',
  WORKFORCE_HR_IMPORT_READ: 'workforce.hr-import:read',
  WORKFORCE_HR_IMPORT_CANCEL: 'workforce.hr-import:cancel',
  WORKFORCE_ROSTER_CORRECT_PAST: 'workforce.roster:correct-past',
  WORKFORCE_LEAVE_POLICY_READ: 'workforce.leave-policy:read',
  WORKFORCE_LEAVE_POLICY_WRITE: 'workforce.leave-policy:write',
  WORKFORCE_LEAVE_BALANCE_READ: 'workforce.leave-balance:read',
  WORKFORCE_LEAVE_BALANCE_ADJUST: 'workforce.leave-balance:adjust',
  WORKFORCE_LEAVE_REQUEST_READ: 'workforce.leave-request:read',
  WORKFORCE_LEAVE_REQUEST_READ_DETAILS: 'workforce.leave-request:read-details',
  WORKFORCE_LEAVE_REQUEST_WRITE: 'workforce.leave-request:write',
  WORKFORCE_LEAVE_REQUEST_DECIDE: 'workforce.leave-request:decide',
  WORKFORCE_LEAVE_REQUEST_APPROVE_HR: 'workforce.leave-request:approve-hr',
  WORKFORCE_LEAVE_REQUEST_CHANGE_TYPE: 'workforce.leave-request:change-type',
  WORKFORCE_SEPARATION_READ: 'workforce.separation:read',
  WORKFORCE_SEPARATION_READ_DETAILS: 'workforce.separation:read-details',
  WORKFORCE_SEPARATION_WRITE: 'workforce.separation:write',
  WORKFORCE_SEPARATION_COMPLETE: 'workforce.separation:complete',
  WORKFORCE_ROSTER_READ: 'workforce.roster:read',
  WORKFORCE_ROSTER_WRITE: 'workforce.roster:write',
  WORKFORCE_ROSTER_APPROVE: 'workforce.roster:approve',
  WORKFORCE_HOLIDAY_CALENDAR_READ: 'workforce.holiday-calendar:read',
  WORKFORCE_HOLIDAY_CALENDAR_WRITE: 'workforce.holiday-calendar:write',
  WORKFORCE_PARAMETER_READ: 'workforce.parameter:read',
  WORKFORCE_PARAMETER_WRITE: 'workforce.parameter:write',
  WORKFORCE_CODE_CONCEPT_READ: 'workforce.code-concept:read',
  WORKFORCE_CODE_CONCEPT_MANAGE: 'workforce.code-concept:manage',
  LOV_READ: 'reference.lov:read',
  LOV_WRITE: 'reference.lov:write',
} as const

/**
 * A permission code from the catalog.
 */
export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

/**
 * Every permission code, for validating values that come from outside the type system.
 */
export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS)

/**
 * Checks whether a string is a permission of the catalog.
 *
 * @param value - Value to check.
 * @returns `true` when the catalog contains it.
 */
export function isPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as readonly string[]).includes(value)
}
