
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsDateString()
  deadline: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  required_level: string;

  @IsString()
  @Matches(/^\d+$/, {
    message: 'Le budget minimum doit être un nombre entier positif.',
  })
  min_budget: string;

  @IsString()
  @Matches(/^\d+$/, {
    message: 'Le budget maximum doit être un nombre entier positif.',
  })
  max_budget: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(32767)
  places_count?: number;
}
