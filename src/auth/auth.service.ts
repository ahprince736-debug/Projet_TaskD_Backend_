
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

import { hash, compare } from 'bcryptjs';

import { createHash, randomBytes } from 'node:crypto';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  // INSCRIPTION D'UN UTILISATEUR
  async register(dto: RegisterDto) {
    // 1. Normaliser les données
    const email = dto.email.trim().toLowerCase();
    const username = dto.username?.trim() || null;

    // 2. Vérifier si l'email est déjà utilisé
    const existingUser = await this.prisma.users.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException(
        'Cette adresse email est déjà utilisée.',
      );
    }

    // 3. Hasher le mot de passe
    const passwordHash = await hash(dto.password, 12);

    // 4. Créer l'utilisateur et son profil
    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.users.create({
        data: {
          last_name: dto.last_name.trim(),
          first_name: dto.first_name.trim(),
          username,
          profession: dto.profession.trim(),
          phone_number: dto.phone_number.trim(),
          email,
          password_hash: passwordHash,
          accept_cgu: dto.accept_cgu,
        },
      });

      // Créer le profil selon le type de compte
      if (dto.account_type === 'collaborator') {
        await tx.collaborators.create({
          data: {
            user_id: createdUser.id,
          },
        });
      } else {
        await tx.delegators.create({
          data: {
            user_id: createdUser.id,
          },
        });
      }

      return createdUser;
    });

    // 5. Ne jamais retourner le hash du mot de passe
    const {
      password_hash: _passwordHash,
      ...safeUser
    } = user;

    return {
      message: 'Compte créé avec succès.',
      account_type: dto.account_type,
      user: safeUser,
    };
  }

  // CONNEXION D'UN UTILISATEUR
  async login(dto: LoginDto) {
    // 1. Normaliser l'identifiant
    const identifier = dto.identifier.trim().toLowerCase();

    // 2. Rechercher l'utilisateur par email ou username
    const user = await this.prisma.users.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier },
        ],
      },
    });

    // 3. Si le compte n'existe pas
    if (!user) {
      throw new UnauthorizedException(
        'Identifiants incorrects.',
      );
    }

    // 4. Refuser les comptes suspendus
    if (user.is_suspended) {
      throw new ForbiddenException(
        'Ce compte est suspendu.',
      );
    }

    // 5. Vérifier les tentatives des 15 dernières minutes
    const fifteenMinutesAgo = new Date(
      Date.now() - 15 * 60 * 1000,
    );

    const failedAttempts =
      await this.prisma.login_attempts.findMany({
        where: {
          user_id: user.id,
          attempted_at: {
            gte: fifteenMinutesAgo,
          },
          sessions: {
            is: null,
          },
        },
        orderBy: {
          attempted_at: 'desc',
        },
        take: 5,
      });

    // 6. Bloquer si 5 échecs sont enregistrés
    if (failedAttempts.length >= 5) {
      const latestFailure =
        failedAttempts[0].attempted_at;

      const lockUntil = new Date(
        latestFailure.getTime() + 15 * 60 * 1000,
      );

      if (lockUntil > new Date()) {
        throw new HttpException(
          'Trop de tentatives. Réessayez dans 15 minutes.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    // 7. Comparer le mot de passe reçu au hash enregistré
    const passwordIsValid = await compare(
      dto.password,
      user.password_hash,
    );

    // 8. Enregistrer une tentative échouée
    if (!passwordIsValid) {
      await this.prisma.login_attempts.create({
        data: {
          user_id: user.id,
        },
      });

      throw new UnauthorizedException(
        'Identifiants incorrects.',
      );
    }

    // 9. Générer un jeton de session aléatoire
    const sessionToken = randomBytes(32).toString('hex');

    // 10. Hasher le jeton avant de le stocker
    const tokenHash = createHash('sha256')
      .update(sessionToken)
      .digest('hex');

    // 11. Créer la tentative réussie et la session
    await this.prisma.$transaction(async (tx) => {
      const loginAttempt = await tx.login_attempts.create({
        data: {
          user_id: user.id,
        },
      });

      await tx.sessions.create({
        data: {
          login_attempt_id: loginAttempt.id,
          token_hash: tokenHash,
        },
      });
    });

    // 12. Ne pas renvoyer le hash du mot de passe
    const {
      password_hash: _passwordHash,
      ...safeUser
    } = user;

    return {
      message: 'Connexion réussie.',
      user: safeUser,
      sessionToken,
    };
  }
}
