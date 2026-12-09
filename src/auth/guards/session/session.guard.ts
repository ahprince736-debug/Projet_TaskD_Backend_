
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { createHash } from 'node:crypto';

import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Récupérer la requête HTTP
    const request = context.switchToHttp().getRequest();

    // 2. Récupérer le jeton dans l'en-tête Authorization
    const authorization = request.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Vous devez être connecté pour effectuer cette action.',
      );
    }

    const sessionToken = authorization.substring(7).trim();

    if (!sessionToken) {
      throw new UnauthorizedException(
        'Jeton de session manquant.',
      );
    }

    // 3. Hasher le jeton reçu
    const tokenHash = createHash('sha256')
      .update(sessionToken)
      .digest('hex');

    // 4. Définir la limite d'inactivité : 7 jours
    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000,
    );

    // 5. Rechercher une session valide
    const session = await this.prisma.sessions.findFirst({
      where: {
        token_hash: tokenHash,
        invalidated_at: null,
        last_activity_at: {
          gte: sevenDaysAgo,
        },
      },
      include: {
        login_attempts: {
          include: {
            users: {
              include: {
                collaborators: true,
                delegators: true,
              },
            },
          },
        },
      },
    });

    // 6. Refuser si la session n'existe pas ou a expiré
    if (!session) {
      throw new UnauthorizedException(
        'Session invalide ou expirée.',
      );
    }

    // 7. Récupérer l'utilisateur lié à la session
    const user = session.login_attempts.users;

    // 8. Refuser les comptes suspendus
    if (user.is_suspended) {
      throw new UnauthorizedException(
        'Ce compte est suspendu.',
      );
    }

    // 9. Actualiser l'activité de la session
    await this.prisma.sessions.update({
      where: {
        id: session.id,
      },
      data: {
        last_activity_at: new Date(),
      },
    });

    // 10. Ajouter l'identité de l'utilisateur à la requête
    request.user = {
      id: user.id,
      accountType: user.collaborators
        ? 'collaborator'
        : 'delegator',
    };

    return true;
  }
}
