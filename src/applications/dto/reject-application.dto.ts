
import {
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class RejectApplicationDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  rejection_reason?: string;
}
