import { Transform, Type } from 'class-transformer'
import {
  Allow,
  IsArray,
  IsBoolean,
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
 * Turns the strings `true` and `false` of a query into booleans.
 *
 * @param params - Value being transformed.
 * @param params.value - The raw value.
 * @returns A boolean for `true` or `false`, else the value unchanged.
 */
function toBoolean({ value }: { value: unknown }): unknown {
  if (value === 'true') {
    return true
  }
  return value === 'false' ? false : value
}

/**
 * One event of a batch. Every field is only named here, so the strict body check lets it through
 * and refuses any other field (biometric data and location have none, `HR-ATT-001`); the service
 * checks each value and refuses a bad event on its own instead of failing the whole batch.
 *
 * @property deviceCode - Code of the clock that reported the event.
 * @property deviceEventId - Identifier the clock gave the event.
 * @property userNumber - The number on the clock.
 * @property at - The instant, ISO 8601 with a time zone.
 * @property direction - In, out or unknown.
 */
export class ClockEventDto {
  @Allow()
  deviceCode!: unknown

  @Allow()
  deviceEventId!: unknown

  @Allow()
  userNumber!: unknown

  @Allow()
  at!: unknown

  @Allow()
  direction?: unknown
}

/**
 * Body of `POST /v1/attendance/events`.
 *
 * @property facilityId - Facility of the clocks.
 * @property events - The events; the service allows 1 to 500.
 */
export class IngestEventsDto {
  @IsMongoId()
  facilityId!: string

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClockEventDto)
  events!: ClockEventDto[]
}

/**
 * Query of `POST /v1/attendance/imports`.
 *
 * @property facilityId - Facility the events belong to.
 * @property apply - False or missing checks the file; true applies a file that was checked.
 * @property checkId - The check of this same file (applying only).
 * @property reason - Why, kept in the change history (applying only).
 */
export class ImportEventsQueryDto {
  @IsMongoId()
  facilityId!: string

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  apply?: boolean

  @IsOptional()
  @IsMongoId()
  checkId?: string

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason?: string
}

/**
 * Query of `GET /v1/attendance/unmatched-events`.
 *
 * @property facilityId - Only events of this facility.
 * @property limit - Page size, 1 to 100.
 * @property offset - Records to skip.
 */
export class ListUnmatchedEventsDto {
  @IsOptional()
  @IsMongoId()
  facilityId?: string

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
 * Body of `POST /v1/attendance/unmatched-events/:id/resolve`.
 *
 * @property employeeId - The employee the event belongs to.
 * @property reason - Why, kept in the change history.
 */
export class ResolveEventDto {
  @IsMongoId()
  employeeId!: string

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason?: string
}
