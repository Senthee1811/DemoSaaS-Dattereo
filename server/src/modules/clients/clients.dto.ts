import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { LIMITS, Trim } from '@/common/validation';

const money = { allowNaN: false, allowInfinity: false, maxDecimalPlaces: 4 };
const percent = { allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 };
/** 0 = bill at cost; capped well above any realistic agency markup to catch fat-fingered input. */
const MAX_MARKUP_PERCENT = 1000;

export class CreateClientDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(LIMITS.NAME)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.NAME)
  slug?: string;

  /** Optional: a client without a configured budget has no client-level cap. */
  @IsOptional()
  @IsNumber(money)
  @Min(LIMITS.MIN_BUDGET_USD)
  @Max(LIMITS.MAX_BUDGET_USD)
  budgetMonthly?: number;

  /** Agency markup over actual provider cost, in percent. Omit or 0 = bill at cost. */
  @IsOptional()
  @IsNumber(percent)
  @Min(0)
  @Max(MAX_MARKUP_PERCENT)
  markupPercent?: number;
}

export class UpdateClientDto {
  @IsUUID()
  id: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(LIMITS.NAME)
  name?: string;

  /** Set null to remove the client-level budget (no cap). */
  @IsOptional()
  @IsNumber(money)
  @Min(LIMITS.MIN_BUDGET_USD)
  @Max(LIMITS.MAX_BUDGET_USD)
  budgetMonthly?: number | null;

  /** Archive/unarchive. An archived client cannot be assigned to new projects. */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  /** Set null to bill at actual cost (no markup). */
  @IsOptional()
  @IsNumber(percent)
  @Min(0)
  @Max(MAX_MARKUP_PERCENT)
  markupPercent?: number | null;
}

export class AssignClientDto {
  @IsUUID()
  projectId: string;

  /** null removes the project's client assignment. */
  @IsOptional()
  @IsUUID()
  clientId?: string | null;
}
