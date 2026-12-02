import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { RecommendationAction } from './recommendations.service';

export class DecideRecommendationDto {
  @IsIn(['acknowledge', 'approve_evaluation', 'dismiss'])
  action: RecommendationAction;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
