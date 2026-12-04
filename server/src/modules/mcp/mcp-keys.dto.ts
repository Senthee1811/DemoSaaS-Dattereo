import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';
import { LIMITS, Trim } from '@/common/validation';

export class CreateMcpKeyDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(LIMITS.NAME)
  name: string;
}

export class RevokeMcpKeyDto {
  @IsUUID()
  id: string;
}
