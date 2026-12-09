import {
  IsNumberString,
  IsOptional,
} from 'class-validator';

export class AcceptApplicationDto {
  @IsOptional()
  @IsNumberString()
  agreed_amount?: string;
}