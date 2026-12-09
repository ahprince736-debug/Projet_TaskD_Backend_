
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class AddCvSkillDto {
  @IsUUID()
  skill_id: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  function?: string;
}
