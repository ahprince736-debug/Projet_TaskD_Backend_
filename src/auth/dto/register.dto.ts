
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Equals,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  // Nom
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  last_name: string;

  // Prénom
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  first_name: string;

  // Nom d'utilisateur facultatif
  @IsOptional()
  @IsString()
  @MaxLength(50)
  username?: string;

  // Profession
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  profession: string;

  // Téléphone au format international
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message: 'Le numéro doit être au format international.',
  })
  phone_number: string;

  // Email
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  // Mot de passe
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Le mot de passe doit contenir une lettre et un chiffre.',
  })
  password: string;

  // L'utilisateur doit accepter les CGU
  @IsBoolean()
  @Equals(true)
  accept_cgu: boolean;

  // Type de compte
  @IsIn(['collaborator', 'delegator'])
  account_type: 'collaborator' | 'delegator';
}
