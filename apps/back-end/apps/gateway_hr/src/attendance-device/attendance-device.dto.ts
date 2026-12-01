import { Transform, Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator'
import { LocalizedTextDto } from '../facility/facility.dto'

/**
 * The kinds of clock.
 */
const KINDS = ['fingerprint', 'face', 'card', 'other'] as const

/**
 * Trims a string value before validation; other values pass through unchanged.
 *
 * @param params - Value being transformed.
 * @param params.value - The raw value.
 * @returns The trimmed string, or the value unchanged.
 */
function trim({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value
}

/**
 * Query of `GET /v1/attendance-devices`.
 *
 * @property facilityId - Only devices of this facility.
 * @property status - Only devices in this status.
 * @property kind - Only devices of this kind.
 * @property limit - Page size, 1 to 100.
 * @property offset - Records to skip.
 */
export class ListAttendanceDevicesDto {
  @IsOptional()
  @IsMongoId()
  facilityId?: string

  @IsOptional()
  @IsIn(['active', 'retired'])
  status?: 'active' | 'retired'

  @IsOptional()
  @IsIn(KINDS)
  kind?: (typeof KINDS)[number]

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number
}

/**
 * The fields a device shares between creation and edit; the service checks the business rules.
 *
 * @property kind - Kind of clock.
 * @property name - Name per language.
 * @property reason - Why, kept in the change history.
 */
export class AttendanceDevicePartsDto {
  @IsOptional()
  @IsIn(KINDS)
  kind?: (typeof KINDS)[number]

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => LocalizedTextDto)
  name?: LocalizedTextDto[]

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason?: string
}

/**
 * Body of `POST /v1/attendance-devices`.
 *
 * @property facilityId - Facility where the clock is.
 * @property code - Device code; the service allows 1 to 32 letters, digits or hyphens.
 * @property kind - Kind of clock.
 */
export class CreateAttendanceDeviceDto extends AttendanceDevicePartsDto {
  @IsMongoId()
  facilityId!: string

  @IsString()
  @MaxLength(64)
  code!: string

  @IsIn(KINDS)
  declare kind: (typeof KINDS)[number]
}

/**
 * Body of `PATCH /v1/attendance-devices/:id`.
 *
 * @property version - Version the client read.
 */
export class UpdateAttendanceDeviceDto extends AttendanceDevicePartsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  version?: number
}

/**
 * Body of `POST /v1/attendance-devices/:id/retire` and `POST /v1/attendance-enrolments/:id/end`.
 *
 * @property version - Version the client read.
 * @property reason - Why, kept in the change history.
 */
export class VersionedReasonDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  version?: number

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason?: string
}

/**
 * Query of `GET /v1/attendance-enrolments`.
 *
 * @property facilityId - Only enrolments of this facility.
 * @property employeeId - Only enrolments of this employee.
 * @property status - Only enrolments in this status.
 * @property limit - Page size, 1 to 100.
 * @property offset - Records to skip.
 */
export class ListAttendanceEnrolmentsDto {
  @IsOptional()
  @IsMongoId()
  facilityId?: string

  @IsOptional()
  @IsMongoId()
  employeeId?: string

  @IsOptional()
  @IsIn(['active', 'ended'])
  status?: 'active' | 'ended'

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number
}

/**
 * Body of `POST /v1/attendance-enrolments`.
 *
 * @property employeeId - The employee.
 * @property facilityId - Facility whose clocks use the number.
 * @property userNumber - Number on the clocks; the service allows 1 to 32 characters.
 * @property reason - Why, kept in the change history.
 */
export class CreateAttendanceEnrolmentDto {
  @IsMongoId()
  employeeId!: string

  @IsMongoId()
  facilityId!: string

  @IsString()
  @MaxLength(64)
  userNumber!: string

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason?: string
}
