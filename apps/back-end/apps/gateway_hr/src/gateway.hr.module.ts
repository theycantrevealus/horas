import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ApplicationConfig } from '@configuration/application'
import { AuthConfig } from '@configuration/auth'
import { ChangeLogConfig } from '@configuration/change-log'
import { EncryptedConfigSchema } from '@configuration/index'
import { EncryptionConfig } from '@configuration/encryption'
import { LoggerConfig } from '@configuration/logger'
import { MongoConfig } from '@configuration/mongo'
import { MongoMainConnectionModule } from '@utility/database/mongo'
import { environmentIdentifier } from '@utility/environment'
import { RepositoryExceptionFilter } from '@utility/filter/repository'
import { RequestLoggingInterceptor } from '@utility/logger/interceptor'
import { LoggerModule } from '@utility/logger/module'
import { AuthenticationGuard } from '@identity/guard/authentication.guard'
import { PermissionsGuard } from '@identity/guard/permissions.guard'
import { IdentityExceptionFilter } from '@identity/identity.filter'
import { IdentityModule } from '@identity/identity.module'
import { WorkforceExceptionFilter } from '@workforce/workforce.filter'
import { CodeConceptManagementModule } from './code-concept/code-concept-management.module'
import { AssignmentManagementModule } from './assignment/assignment-management.module'
import { AppointmentManagementModule } from './appointment/appointment-management.module'
import { CoverageManagementModule } from './coverage-requirement/coverage-management.module'
import { LeaveBalanceManagementModule } from './leave-balance/leave-balance-management.module'
import { LeaveRequestManagementModule } from './leave-request/leave-request-management.module'
import { SeparationManagementModule } from './separation/separation-management.module'
import { LeavePolicyManagementModule } from './leave-policy/leave-policy-management.module'
import { HrImportManagementModule } from './hr-import/hr-import-management.module'
import { EligibilityManagementModule } from './eligibility/eligibility-management.module'
import { PracticeScheduleManagementModule } from './practice-schedule/practice-schedule-management.module'
import { RosterImportManagementModule } from './roster-import/roster-import-management.module'
import { ShiftSwapManagementModule } from './shift-swap/shift-swap-management.module'
import { RosterAssignmentManagementModule } from './roster-assignment/roster-assignment-management.module'
import { RosterManagementModule } from './roster/roster-management.module'
import { HolidayManagementModule } from './holiday/holiday-management.module'
import { ShiftManagementModule } from './shift/shift-management.module'
import { AttendanceDeviceManagementModule } from './attendance-device/attendance-device-management.module'
import { AttendanceManagementModule } from './attendance/attendance-management.module'
import { CommitteeMembershipManagementModule } from './committee-membership/committee-membership-management.module'
import { CredentialingManagementModule } from './credentialing/credentialing-management.module'
import { PrivilegeManagementModule } from './privilege/privilege-management.module'
import { CpdManagementModule } from './credit/cpd-management.module'
import { LicenseManagementModule } from './license/license-management.module'
import { ContractManagementModule } from './contract/contract-management.module'
import { EmployeeManagementModule } from './employee/employee-management.module'
import { FacilityManagementModule } from './facility/facility-management.module'
import { UnitManagementModule } from './unit/unit-management.module'
import { GatewayHrController } from './gateway.hr.controller'
import { OrganizationManagementModule } from './organization/organization-management.module'
import { ParameterManagementModule } from './parameter/parameter-management.module'
import { PrivateProfileManagementModule } from './private-profile/private-profile-management.module'
import { PositionManagementModule } from './position/position-management.module'

/**
 * Root module of the HR gateway. Sign-in is shared with the back-office gateway: the same
 * guards, JWT secret and database (HR plan decision D1). Login and refresh stay on the
 * back-office gateway.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        `${environmentIdentifier}/application.env`,
        `${environmentIdentifier}/mongo.env`,
        `${environmentIdentifier}/logger.env`,
        `${environmentIdentifier}/change-log.env`,
        `${environmentIdentifier}/auth.env`,
        `${environmentIdentifier}/encryption.env`,
      ],
      load: [
        ApplicationConfig,
        MongoConfig,
        LoggerConfig,
        ChangeLogConfig,
        AuthConfig,
        EncryptionConfig,
      ],
      validationSchema: EncryptedConfigSchema,
    }),
    LoggerModule,
    MongoMainConnectionModule,
    IdentityModule,
    OrganizationManagementModule,
    FacilityManagementModule,
    UnitManagementModule,
    PositionManagementModule,
    ParameterManagementModule,
    EmployeeManagementModule,
    ContractManagementModule,
    AssignmentManagementModule,
    CommitteeMembershipManagementModule,
    LicenseManagementModule,
    CpdManagementModule,
    PrivilegeManagementModule,
    CredentialingManagementModule,
    AppointmentManagementModule,
    ShiftManagementModule,
    AttendanceDeviceManagementModule,
    AttendanceManagementModule,
    HolidayManagementModule,
    RosterManagementModule,
    RosterAssignmentManagementModule,
    RosterImportManagementModule,
    ShiftSwapManagementModule,
    PracticeScheduleManagementModule,
    EligibilityManagementModule,
    HrImportManagementModule,
    CoverageManagementModule,
    PrivateProfileManagementModule,
    CodeConceptManagementModule,
    LeavePolicyManagementModule,
    LeaveBalanceManagementModule,
    LeaveRequestManagementModule,
    SeparationManagementModule,
  ],
  controllers: [GatewayHrController],
  providers: [
    { provide: APP_FILTER, useClass: RepositoryExceptionFilter },
    { provide: APP_FILTER, useClass: IdentityExceptionFilter },
    { provide: APP_FILTER, useClass: WorkforceExceptionFilter },
    // Order matters: authenticate first, so the permission guard sees `request.user`.
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_INTERCEPTOR, useClass: RequestLoggingInterceptor },
  ],
})
export class GatewayHrModule {}
