import {
  REPOSITORY_CODE_CONCEPT,
  REPOSITORY_COMMITTEE_MEMBERSHIP,
  REPOSITORY_CPD_RECORD,
  REPOSITORY_CPD_SUMMARY,
  REPOSITORY_CREDENTIAL_APPLICATION,
  REPOSITORY_CLINICAL_APPOINTMENT,
  REPOSITORY_CREDENTIAL_ASSESSMENT,
  REPOSITORY_PRIVILEGE_GRANT,
  REPOSITORY_COVERAGE_REQUIREMENT,
  REPOSITORY_LEAVE_LEDGER,
  REPOSITORY_LEAVE_REQUEST,
  REPOSITORY_LEAVE_REQUEST_DETAIL,
  REPOSITORY_SEPARATION,
  REPOSITORY_SEPARATION_DETAIL,
  REPOSITORY_LEAVE_POLICY,
  REPOSITORY_HOLIDAY_CALENDAR,
  REPOSITORY_ROSTER,
  REPOSITORY_ROSTER_ASSIGNMENT,
  REPOSITORY_SHIFT_SWAP_REQUEST,
  REPOSITORY_PRACTICE_SCHEDULE,
  REPOSITORY_PRACTICE_SCHEDULE_EXCEPTION,
  REPOSITORY_HR_IMPORT,
  REPOSITORY_SHIFT_DEFINITION,
  REPOSITORY_ATTENDANCE_DEVICE,
  REPOSITORY_CLOCK_EVENT,
  REPOSITORY_ATTENDANCE_ENROLMENT,
  REPOSITORY_EMPLOYEE,
  REPOSITORY_EMPLOYEE_PRIVATE_PROFILE,
  REPOSITORY_EMPLOYMENT_CONTRACT,
  REPOSITORY_FACILITY,
  REPOSITORY_HR_PARAMETER,
  REPOSITORY_ORGANIZATION,
  REPOSITORY_ORGANIZATION_UNIT,
  REPOSITORY_POSITION,
  REPOSITORY_POSITION_ASSIGNMENT,
  REPOSITORY_PRIVILEGE_CATALOG,
  REPOSITORY_PROFESSIONAL_LICENSE,
} from '@repository/token'
import { CodeConceptEntity } from '@repository/mongo/schema/code-concept'
import { CommitteeMembershipEntity } from '@repository/mongo/schema/committee-membership'
import { CpdRecordEntity } from '@repository/mongo/schema/cpd-record'
import { CpdSummaryEntity } from '@repository/mongo/schema/cpd-summary'
import { CredentialApplicationEntity } from '@repository/mongo/schema/credential-application'
import { ClinicalAppointmentEntity } from '@repository/mongo/schema/clinical-appointment'
import { CredentialAssessmentEntity } from '@repository/mongo/schema/credential-assessment'
import { PrivilegeGrantEntity } from '@repository/mongo/schema/privilege-grant'
import { CoverageRequirementEntity } from '@repository/mongo/schema/coverage-requirement'
import { LeaveLedgerEntryEntity } from '@repository/mongo/schema/leave-ledger'
import { LeaveRequestEntity } from '@repository/mongo/schema/leave-request'
import { LeaveRequestDetailEntity } from '@repository/mongo/schema/leave-request-detail'
import { SeparationEntity } from '@repository/mongo/schema/separation'
import { SeparationDetailEntity } from '@repository/mongo/schema/separation-detail'
import { LeavePolicyEntity } from '@repository/mongo/schema/leave-policy'
import { RosterAssignmentEntity } from '@repository/mongo/schema/roster-assignment'
import { PracticeScheduleEntity } from '@repository/mongo/schema/practice-schedule'
import { PracticeScheduleExceptionEntity } from '@repository/mongo/schema/practice-schedule-exception'
import { ShiftSwapRequestEntity } from '@repository/mongo/schema/shift-swap-request'
import { RosterEntity } from '@repository/mongo/schema/roster'
import { HrImportEntity } from '@repository/mongo/schema/hr-import'
import { HolidayCalendarEntity } from '@repository/mongo/schema/holiday-calendar'
import { ShiftDefinitionEntity } from '@repository/mongo/schema/shift-definition'
import { AttendanceDeviceEntity } from '@repository/mongo/schema/attendance-device'
import { ClockEventEntity } from '@repository/mongo/schema/clock-event'
import { AttendanceEnrolmentEntity } from '@repository/mongo/schema/attendance-enrolment'
import { EmployeePrivateProfileEntity } from '@repository/mongo/schema/employee-private-profile'
import { EmploymentContractEntity } from '@repository/mongo/schema/employment-contract'
import { EmployeeEntity } from '@repository/mongo/schema/employee'
import { FacilityEntity } from '@repository/mongo/schema/facility'
import { HrParameterEntity } from '@repository/mongo/schema/hr-parameter'
import { OrganizationEntity } from '@repository/mongo/schema/organization'
import { OrganizationUnitEntity } from '@repository/mongo/schema/organization-unit'
import { PositionEntity } from '@repository/mongo/schema/position'
import { PositionAssignmentEntity } from '@repository/mongo/schema/position-assignment'
import { PrivilegeCatalogEntity } from '@repository/mongo/schema/privilege-catalog'
import { ProfessionalLicenseEntity } from '@repository/mongo/schema/professional-license'
import {
  InMemoryCodeConcepts,
  InMemoryCommitteeMemberships,
  InMemoryCpdRecords,
  InMemoryCpdSummaries,
  InMemoryCredentialApplications,
  InMemoryClinicalAppointments,
  InMemoryCredentialAssessments,
  InMemoryPrivilegeGrants,
  InMemoryCoverageRequirements,
  InMemoryLeaveLedger,
  InMemoryLeaveRequestDetails,
  InMemorySeparationDetails,
  InMemorySeparations,
  InMemoryLeaveRequests,
  InMemoryLeavePolicies,
  InMemoryHolidayCalendars,
  InMemoryRosterAssignments,
  InMemoryPracticeScheduleExceptions,
  InMemoryPracticeSchedules,
  InMemoryShiftSwapRequests,
  InMemoryRosters,
  InMemoryHrImports,
  InMemoryShiftDefinitions,
  InMemoryAttendanceDevices,
  InMemoryClockEvents,
  InMemoryAttendanceEnrolments,
  InMemoryEmployeePrivateProfiles,
  InMemoryEmployees,
  InMemoryEmploymentContracts,
  InMemoryFacilities,
  InMemoryHrParameters,
  InMemoryOrganizations,
  InMemoryOrganizationUnits,
  InMemoryPositionAssignments,
  InMemoryPrivilegeCatalog,
  InMemoryProfessionalLicenses,
  InMemoryPositions,
} from '@workforce/testing/in-memory'
import { createTestFieldCipher } from '@utility/testing/test-field-cipher'
import { type HrGatewayOptions } from './hr-gateway'

/**
 * In-memory repositories for every collection `WorkforceModule` uses, and the harness options
 * that plug them in. Each HR group adds its repository here, so a gateway test never needs
 * to know which repositories the module holds.
 *
 * @property organizations - Organization repository.
 * @property facilities - Facility repository.
 * @property codeConcepts - Code concept repository.
 * @property units - Organization unit repository.
 * @property positions - Position repository.
 * @property parameters - HR parameter repository.
 * @property employees - Employee repository.
 * @property contracts - Employment contract repository.
 * @property privateProfiles - Employee private profile repository.
 * @property assignments - Position assignment repository.
 * @property committeeMemberships - Committee membership repository.
 * @property licenses - Professional license repository.
 * @property cpdRecords - CPD record repository.
 * @property cpdSummaries - CPD summary repository.
 * @property privileges - Privilege catalog repository.
 * @property applications - Credential application repository.
 * @property assessments - Credential assessment repository.
 * @property appointments - Clinical appointment (SPK) repository.
 * @property grants - Privilege grant repository.
 * @property shifts - Shift definition repository.
 * @property attendanceDevices - Attendance device repository.
 * @property clockEvents - Clock event repository.
 * @property attendanceEnrolments - Attendance enrolment repository.
 * @property holidayCalendars - Holiday calendar repository.
 * @property hrImports - HR import repository.
 * @property coverage - Coverage requirement repository.
 * @property leavePolicies - Leave policy repository.
 * @property leaveLedger - Leave ledger repository.
 * @property leaveRequests - Leave request repository.
 * @property leaveRequestDetails - Leave request detail repository.
 * @property rosters - Roster repository.
 * @property rosterAssignments - Roster assignment repository.
 * @property swaps - Shift swap request repository.
 * @property practiceSchedules - Practice schedule repository.
 * @property practiceExceptions - Practice schedule exception repository.
 * @property options - `entities` and `repositories` for `createHrGateway`.
 */
export interface InMemoryWorkforce {
  organizations: InMemoryOrganizations
  facilities: InMemoryFacilities
  codeConcepts: InMemoryCodeConcepts
  units: InMemoryOrganizationUnits
  positions: InMemoryPositions
  parameters: InMemoryHrParameters
  employees: InMemoryEmployees
  contracts: InMemoryEmploymentContracts
  privateProfiles: InMemoryEmployeePrivateProfiles
  assignments: InMemoryPositionAssignments
  committeeMemberships: InMemoryCommitteeMemberships
  licenses: InMemoryProfessionalLicenses
  cpdRecords: InMemoryCpdRecords
  cpdSummaries: InMemoryCpdSummaries
  privileges: InMemoryPrivilegeCatalog
  applications: InMemoryCredentialApplications
  assessments: InMemoryCredentialAssessments
  appointments: InMemoryClinicalAppointments
  grants: InMemoryPrivilegeGrants
  shifts: InMemoryShiftDefinitions
  attendanceDevices: InMemoryAttendanceDevices
  clockEvents: InMemoryClockEvents
  attendanceEnrolments: InMemoryAttendanceEnrolments
  holidayCalendars: InMemoryHolidayCalendars
  hrImports: InMemoryHrImports
  coverage: InMemoryCoverageRequirements
  leavePolicies: InMemoryLeavePolicies
  leaveLedger: InMemoryLeaveLedger
  leaveRequests: InMemoryLeaveRequests
  leaveRequestDetails: InMemoryLeaveRequestDetails
  separations: InMemorySeparations
  separationDetails: InMemorySeparationDetails
  rosters: InMemoryRosters
  rosterAssignments: InMemoryRosterAssignments
  swaps: InMemoryShiftSwapRequests
  practiceSchedules: InMemoryPracticeSchedules
  practiceExceptions: InMemoryPracticeScheduleExceptions
  options: Pick<HrGatewayOptions, 'entities' | 'repositories'>
}

/**
 * Creates empty in-memory repositories for a gateway test.
 *
 * @returns The repositories and the harness options.
 */
export function createInMemoryWorkforce(): InMemoryWorkforce {
  const organizations = new InMemoryOrganizations()
  const facilities = new InMemoryFacilities()
  const codeConcepts = new InMemoryCodeConcepts()
  const units = new InMemoryOrganizationUnits()
  const positions = new InMemoryPositions()
  const parameters = new InMemoryHrParameters()
  const employees = new InMemoryEmployees()
  const contracts = new InMemoryEmploymentContracts()
  const privateProfiles = new InMemoryEmployeePrivateProfiles(
    createTestFieldCipher(),
  )
  const assignments = new InMemoryPositionAssignments()
  const committeeMemberships = new InMemoryCommitteeMemberships()
  const licenses = new InMemoryProfessionalLicenses()
  const cpdRecords = new InMemoryCpdRecords()
  const cpdSummaries = new InMemoryCpdSummaries()
  const privileges = new InMemoryPrivilegeCatalog()
  const applications = new InMemoryCredentialApplications()
  const assessments = new InMemoryCredentialAssessments()
  const appointments = new InMemoryClinicalAppointments()
  const grants = new InMemoryPrivilegeGrants()
  const shifts = new InMemoryShiftDefinitions()
  const attendanceDevices = new InMemoryAttendanceDevices()
  const clockEvents = new InMemoryClockEvents()
  const attendanceEnrolments = new InMemoryAttendanceEnrolments()
  const holidayCalendars = new InMemoryHolidayCalendars()
  const hrImports = new InMemoryHrImports()
  const coverage = new InMemoryCoverageRequirements()
  const leavePolicies = new InMemoryLeavePolicies()
  const leaveLedger = new InMemoryLeaveLedger()
  const leaveRequests = new InMemoryLeaveRequests()
  const leaveRequestDetails = new InMemoryLeaveRequestDetails()
  const separations = new InMemorySeparations()
  const separationDetails = new InMemorySeparationDetails()
  const rosters = new InMemoryRosters()
  const rosterAssignments = new InMemoryRosterAssignments()
  const swaps = new InMemoryShiftSwapRequests()
  const practiceSchedules = new InMemoryPracticeSchedules()
  const practiceExceptions = new InMemoryPracticeScheduleExceptions()
  return {
    organizations,
    facilities,
    codeConcepts,
    units,
    positions,
    parameters,
    employees,
    contracts,
    privateProfiles,
    assignments,
    committeeMemberships,
    licenses,
    cpdRecords,
    cpdSummaries,
    privileges,
    applications,
    assessments,
    appointments,
    grants,
    shifts,
    attendanceDevices,
    clockEvents,
    attendanceEnrolments,
    holidayCalendars,
    hrImports,
    coverage,
    leavePolicies,
    leaveLedger,
    leaveRequests,
    leaveRequestDetails,
    separations,
    separationDetails,
    rosters,
    rosterAssignments,
    swaps,
    practiceSchedules,
    practiceExceptions,
    options: {
      entities: [
        OrganizationEntity,
        FacilityEntity,
        CodeConceptEntity,
        OrganizationUnitEntity,
        PositionEntity,
        HrParameterEntity,
        EmployeeEntity,
        EmploymentContractEntity,
        EmployeePrivateProfileEntity,
        PositionAssignmentEntity,
        CommitteeMembershipEntity,
        ProfessionalLicenseEntity,
        CpdRecordEntity,
        CpdSummaryEntity,
        PrivilegeCatalogEntity,
        CredentialApplicationEntity,
        CredentialAssessmentEntity,
        ClinicalAppointmentEntity,
        PrivilegeGrantEntity,
        ShiftDefinitionEntity,
        AttendanceDeviceEntity,
        ClockEventEntity,
        AttendanceEnrolmentEntity,
        HolidayCalendarEntity,
        HrImportEntity,
        CoverageRequirementEntity,
        LeavePolicyEntity,
        LeaveLedgerEntryEntity,
        LeaveRequestEntity,
        LeaveRequestDetailEntity,
        SeparationEntity,
        SeparationDetailEntity,
        RosterEntity,
        RosterAssignmentEntity,
        ShiftSwapRequestEntity,
        PracticeScheduleEntity,
        PracticeScheduleExceptionEntity,
      ],
      repositories: [
        [REPOSITORY_ORGANIZATION, organizations],
        [REPOSITORY_FACILITY, facilities],
        [REPOSITORY_CODE_CONCEPT, codeConcepts],
        [REPOSITORY_ORGANIZATION_UNIT, units],
        [REPOSITORY_POSITION, positions],
        [REPOSITORY_HR_PARAMETER, parameters],
        [REPOSITORY_EMPLOYEE, employees],
        [REPOSITORY_EMPLOYMENT_CONTRACT, contracts],
        [REPOSITORY_EMPLOYEE_PRIVATE_PROFILE, privateProfiles],
        [REPOSITORY_POSITION_ASSIGNMENT, assignments],
        [REPOSITORY_COMMITTEE_MEMBERSHIP, committeeMemberships],
        [REPOSITORY_PROFESSIONAL_LICENSE, licenses],
        [REPOSITORY_CPD_RECORD, cpdRecords],
        [REPOSITORY_CPD_SUMMARY, cpdSummaries],
        [REPOSITORY_PRIVILEGE_CATALOG, privileges],
        [REPOSITORY_CREDENTIAL_APPLICATION, applications],
        [REPOSITORY_CREDENTIAL_ASSESSMENT, assessments],
        [REPOSITORY_CLINICAL_APPOINTMENT, appointments],
        [REPOSITORY_PRIVILEGE_GRANT, grants],
        [REPOSITORY_SHIFT_DEFINITION, shifts],
        [REPOSITORY_ATTENDANCE_DEVICE, attendanceDevices],
        [REPOSITORY_CLOCK_EVENT, clockEvents],
        [REPOSITORY_ATTENDANCE_ENROLMENT, attendanceEnrolments],
        [REPOSITORY_HOLIDAY_CALENDAR, holidayCalendars],
        [REPOSITORY_HR_IMPORT, hrImports],
        [REPOSITORY_COVERAGE_REQUIREMENT, coverage],
        [REPOSITORY_LEAVE_POLICY, leavePolicies],
        [REPOSITORY_LEAVE_LEDGER, leaveLedger],
        [REPOSITORY_LEAVE_REQUEST, leaveRequests],
        [REPOSITORY_LEAVE_REQUEST_DETAIL, leaveRequestDetails],
        [REPOSITORY_SEPARATION, separations],
        [REPOSITORY_SEPARATION_DETAIL, separationDetails],
        [REPOSITORY_ROSTER, rosters],
        [REPOSITORY_ROSTER_ASSIGNMENT, rosterAssignments],
        [REPOSITORY_SHIFT_SWAP_REQUEST, swaps],
        [REPOSITORY_PRACTICE_SCHEDULE, practiceSchedules],
        [REPOSITORY_PRACTICE_SCHEDULE_EXCEPTION, practiceExceptions],
      ],
    },
  }
}
