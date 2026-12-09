
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { RejectApplicationDto } from './dto/reject-application.dto.js';
import { AcceptApplicationDto } from './dto/accept-application.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    taskId: string,
    collaboratorId: string,
    dto: CreateApplicationDto,
  ) {
    // 1. Vérifier que la tâche existe
    const task = await this.prisma.tasks.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Cette tâche n’existe pas.');
    }

    // 2. Vérifier que l'utilisateur est un collaborateur
    const collaborator = await this.prisma.collaborators.findUnique({
      where: { user_id: collaboratorId },
    });

    if (!collaborator) {
      throw new ForbiddenException(
        'Seul un collaborateur peut postuler à une tâche.',
      );
    }

    // 3. Vérifier si le collaborateur a déjà postulé
    const existingApplication =
      await this.prisma.applications.findUnique({
        where: {
          collaborator_id_task_id: {
            collaborator_id: collaboratorId,
            task_id: taskId,
          },
        },
      });

    if (existingApplication) {
      throw new ConflictException(
        'Vous avez déjà postulé à cette tâche.',
      );
    }

    // 4. Créer la candidature
    const application = await this.prisma.applications.create({
      data: {
        collaborator_id: collaboratorId,
        task_id: taskId,
        motivation_message: dto.motivation_message?.trim() || null,
      },
    });

    return application;
  }


async findByTask(
  taskId: string,
  delegatorId: string,
) {
  // 1. Vérifier que la tâche existe
  const task = await this.prisma.tasks.findUnique({
    where: { id: taskId },
    include: {
      offers: true,
    },
  });

  if (!task) {
    throw new NotFoundException(
      'Cette tâche n’existe pas.',
    );
  }

  // 2. Vérifier que l'offre appartient à ce délégant
  if (task.offers.delegator_id !== delegatorId) {
    throw new ForbiddenException(
      'Vous ne pouvez pas consulter les candidatures de cette tâche.',
    );
  }

  // 3. Récupérer les candidatures et les informations des collaborateurs
  const applications =
    await this.prisma.applications.findMany({
      where: {
        task_id: taskId,
      },
      include: {
        collaborators: {
          include: {
            users: {
              select: {
                first_name: true,
                last_name: true,
                profession: true,
              },
            },
          },
        },
      },
      orderBy: {
        applied_at: 'desc',
      },
    });

  return applications;
}



async accept(
  taskId: string,
  collaboratorId: string,
  delegatorId: string,
  dto: AcceptApplicationDto,
) {
  try {
    return await this.prisma.$transaction(
      async (tx) => {
        // 1. Vérifier que la tâche existe
        const task = await tx.tasks.findUnique({
          where: { id: taskId },
          include: {
            offers: true,
          },
        });

        if (!task) {
          throw new NotFoundException(
            'Cette tâche n’existe pas.',
          );
        }

        // 2. Vérifier que la tâche appartient au délégant
        if (task.offers.delegator_id !== delegatorId) {
          throw new ForbiddenException(
            'Vous ne pouvez pas accepter une candidature pour cette tâche.',
          );
        }

        // 3. Vérifier que la candidature existe
        const application =
          await tx.applications.findUnique({
            where: {
              collaborator_id_task_id: {
                collaborator_id: collaboratorId,
                task_id: taskId,
              },
            },
          });

        if (!application) {
          throw new NotFoundException(
            'Cette candidature n’existe pas.',
          );
        }

        // 4. Vérifier que la candidature est en attente
        if (application.status !== 'sent') {
          throw new ConflictException(
            'Seule une candidature en attente peut être acceptée.',
          );
        }

        // 5. Compter les collaborateurs déjà sélectionnés
        const selectedCount =
          await tx.applications.count({
            where: {
              task_id: taskId,
              status: 'selected',
            },
          });

        // 6. Vérifier le nombre de places disponibles
        if (selectedCount >= task.places_count) {
          throw new ConflictException(
            'Toutes les places disponibles pour cette tâche sont déjà attribuées.',
          );
        }

        // 7. Accepter la candidature
        return tx.applications.update({
          where: {
            collaborator_id_task_id: {
              collaborator_id: collaboratorId,
              task_id: taskId,
            },
          },
          data: {
            status: 'selected',
            decided_at: new Date(),
            agreed_amount:
              dto.agreed_amount !== undefined
                ? BigInt(dto.agreed_amount)
                : null,
          },
        });
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  } catch (error) {
    // 8. Gérer un conflit de transaction concurrente
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2034'
    ) {
      throw new ConflictException(
        'Une autre acceptation a été effectuée en même temps. Veuillez réessayer.',
      );
    }

    throw error;
  }
}


async reject(
  taskId: string,
  collaboratorId: string,
  delegatorId: string,
  dto: RejectApplicationDto,
) {
  // 1. Vérifier que la tâche existe
  const task = await this.prisma.tasks.findUnique({
    where: { id: taskId },
    include: {
      offers: true,
    },
  });

  if (!task) {
    throw new NotFoundException(
      'Cette tâche n’existe pas.',
    );
  }

  // 2. Vérifier que la tâche appartient au délégant
  if (task.offers.delegator_id !== delegatorId) {
    throw new ForbiddenException(
      'Vous ne pouvez pas refuser une candidature pour cette tâche.',
    );
  }

  // 3. Vérifier que la candidature existe
  const application =
    await this.prisma.applications.findUnique({
      where: {
        collaborator_id_task_id: {
          collaborator_id: collaboratorId,
          task_id: taskId,
        },
      },
    });

  if (!application) {
    throw new NotFoundException(
      'Cette candidature n’existe pas.',
    );
  }

  // 4. Vérifier que la candidature n'est pas déjà acceptée
  if (application.status === 'selected') {
    throw new ConflictException(
      'Cette candidature a déjà été acceptée et ne peut pas être refusée.',
    );
  }

  // 5. Refuser la candidature
  return this.prisma.applications.update({
    where: {
      collaborator_id_task_id: {
        collaborator_id: collaboratorId,
        task_id: taskId,
      },
    },
    data: {
      status: 'rejected',
      decided_at: new Date(),
      rejection_reason:
        dto.rejection_reason?.trim() || null,
    },
  });
}

async withdraw(
  taskId: string,
  collaboratorId: string,
) {
  // 1. Vérifier que la candidature existe
  const application =
    await this.prisma.applications.findUnique({
      where: {
        collaborator_id_task_id: {
          collaborator_id: collaboratorId,
          task_id: taskId,
        },
      },
    });

  if (!application) {
    throw new NotFoundException(
      'Cette candidature n’existe pas.',
    );
  }

  // 2. Vérifier que la candidature est encore en attente
  if (application.status !== 'sent') {
    throw new ConflictException(
      'Seule une candidature en attente peut être retirée.',
    );
  }

  // 3. Retirer la candidature
  return this.prisma.applications.update({
    where: {
      collaborator_id_task_id: {
        collaborator_id: collaboratorId,
        task_id: taskId,
      },
    },
    data: {
      status: 'withdrawn',
      withdrawn_at: new Date(),
    },
  });
}

async findMyApplications(collaboratorId: string) {
  // 1. Récupérer les candidatures du collaborateur connecté
  const applications =
    await this.prisma.applications.findMany({
      where: {
        collaborator_id: collaboratorId,
      },
      include: {
        tasks: {
          select: {
            id: true,
            name: true,
            description: true,
            deadline: true,
            status: true,
            min_budget: true,
            max_budget: true,
            currency: true,
          },
        },
      },
      orderBy: {
        applied_at: 'desc',
      },
    });

  return applications;
}
}
