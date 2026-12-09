
import {
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LoginDto {
  // Email ou nom d'utilisateur
  @IsString()
  @IsNotEmpty()
  @MaxLength(254)
  identifier: string;

  // Mot de passe fourni lors de la connexion
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;
}