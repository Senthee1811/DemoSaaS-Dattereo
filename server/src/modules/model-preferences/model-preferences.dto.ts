import { IsIn, IsOptional, IsString, IsNotEmpty, IsUUID, MaxLength } from 'class-validator';
import { Trim } from '@/common/validation';

export class SetModelPreferenceDto {
  @IsIn(['ORG', 'PROJECT'])
  scope: 'ORG' | 'PROJECT';

  /** Required when scope is PROJECT; ignored (must be absent) when scope is ORG. */
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  model: string;
}
