
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateOfferDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+$/, {
    message: 'Le budget minimum doit être un nombre entier positif.',
  })
  min_budget?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+$/, {
    message: 'Le budget maximum doit être un nombre entier positif.',
  })
  max_budget?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  currency?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
