import { IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReconcileAttemptDto {
  @IsOptional()
  @IsIn(['NOT_CHARGED_CONFIRMED', 'CHARGED_CONFIRMED'])
  status?: string;

  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 6 })
  costUsd?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
