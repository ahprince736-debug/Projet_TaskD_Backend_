
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateCvDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  function: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  biography?: string;
}
