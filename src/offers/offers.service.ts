
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';
import { UpdateOfferDto } from './dto/update-offer.dto.js';

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  // Créer une offre
  async create(dto: CreateOfferDto, delegatorId: string) {
    const minBudget = BigInt(dto.min_budget);
    const maxBudget = BigInt(dto.max_budget);

    if (minBudget > maxBudget) {
      throw new BadRequestException(
        'Le budget minimum ne peut pas dépasser le budget maximum.',
      );
    }

    const delegator = await this.prisma.delegators.findUnique({
      where: {
        user_id: delegatorId,
      },
    });

    if (!delegator) {
      throw new ForbiddenException(
        'Seul un délégateur peut créer une offre.',
      );
    }

    const offer = await this.prisma.offers.create({
      data: {
        name: dto.name.trim(),
        min_budget: minBudget,
        max_budget: maxBudget,
        currency: dto.currency?.toUpperCase() ?? 'XOF',
        description: dto.description?.trim() || null,
        delegator_id: delegatorId,
      },
    });

    return {
      ...offer,
      min_budget: offer.min_budget.toString(),
      max_budget: offer.max_budget.toString(),
    };
  }

  // Consulter les offres du délégateur connecté
  async findMyOffers(delegatorId: string) {
    const offers = await this.prisma.offers.findMany({
      where: {
        delegator_id: delegatorId,
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    return offers.map((offer) => ({
      ...offer,
      min_budget: offer.min_budget.toString(),
      max_budget: offer.max_budget.toString(),
    }));
  }

  // Consulter une offre par son identifiant
  async findOne(offerId: string) {
    const offer = await this.prisma.offers.findUnique({
      where: {
        id: offerId,
      },
    });

    if (!offer) {
      throw new NotFoundException('Cette offre n’existe pas.');
    }

    return {
      ...offer,
      min_budget: offer.min_budget.toString(),
      max_budget: offer.max_budget.toString(),
    };
  }

  // Modifier une offre
  async update(
    offerId: string,
    delegatorId: string,
    dto: UpdateOfferDto,
  ) {
    const existingOffer = await this.prisma.offers.findUnique({
      where: {
        id: offerId,
      },
    });

    if (!existingOffer) {
      throw new NotFoundException('Cette offre n’existe pas.');
    }

    if (existingOffer.delegator_id !== delegatorId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier une offre qui ne vous appartient pas.',
      );
    }

    const minBudget =
      dto.min_budget !== undefined
        ? BigInt(dto.min_budget)
        : existingOffer.min_budget;

    const maxBudget =
      dto.max_budget !== undefined
        ? BigInt(dto.max_budget)
        : existingOffer.max_budget;

    if (minBudget > maxBudget) {
      throw new BadRequestException(
        'Le budget minimum ne peut pas dépasser le budget maximum.',
      );
    }

   
    const updatedOffer = await this.prisma.offers.update({
      where: {
        id: offerId,
      },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name.trim(),
        }),
        ...(dto.min_budget !== undefined && {
          min_budget: minBudget,
        }),
        ...(dto.max_budget !== undefined && {
          max_budget: maxBudget,
        }),
        ...(dto.currency !== undefined && {
          currency: dto.currency.toUpperCase(),
        }),
        ...(dto.description !== undefined && {
          description: dto.description.trim() || null,
        }),
      },
    });

    return {
      ...updatedOffer,
      min_budget: updatedOffer.min_budget.toString(),
      max_budget: updatedOffer.max_budget.toString(),
    };


   
  }

  // Supprimer une offre
  async remove(offerId: string, delegatorId: string) {
    const existingOffer = await this.prisma.offers.findUnique({
      where: {
        id: offerId,
      },
    });

    if (!existingOffer) {
      throw new NotFoundException('Cette offre n’existe pas.');
    }

    if (existingOffer.delegator_id !== delegatorId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas supprimer une offre qui ne vous appartient pas.',
      );
    }

    await this.prisma.offers.delete({
      where: {
        id: offerId,
      },
    });

    return {
      message: 'L’offre a été supprimée avec succès.',
    };
  }


  async createTask(
    offerId: string,
    delegatorId: string,
    dto: CreateTaskDto,
  ) {
    // 1. Vérifier que l'offre existe
    const offer = await this.prisma.offers.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException(
        'Cette offre n’existe pas.',
      );
    }

    // 2. Vérifier que l'offre appartient au délégateur connecté
    if (offer.delegator_id !== delegatorId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas ajouter une tâche à une offre qui ne vous appartient pas.',
      );
    }

    // 3. Convertir les budgets en BigInt
    const minBudget = BigInt(dto.min_budget);
    const maxBudget = BigInt(dto.max_budget);

    // 4. Vérifier la cohérence des budgets
    if (minBudget > maxBudget) {
      throw new BadRequestException(
        'Le budget minimum ne peut pas dépasser le budget maximum.',
      );
    }

    // 5. Créer la tâche dans la base de données
    const task = await this.prisma.tasks.create({
      data: {
        name: dto.name.trim(),
        description: dto.description.trim(),
        deadline: new Date(dto.deadline),
        min_budget: minBudget,
        max_budget: maxBudget,
        required_level: dto.required_level.trim(),
        places_count: dto.places_count ?? 1,
        offer_id: offerId,
      },
    });

    // 6. Convertir les budgets pour pouvoir les envoyer en JSON
    return {
      ...task,
      min_budget: task.min_budget.toString(),
      max_budget: task.max_budget.toString(),
    };
  }

  async findTasksByOffer(offerId: string) {
    // 1. Vérifier que l'offre existe
    const offer = await this.prisma.offers.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException('Cette offre n’existe pas.');
    }

    // 2. Récupérer les tâches liées à cette offre
    const tasks = await this.prisma.tasks.findMany({
      where: { offer_id: offerId },
      orderBy: { created_at: 'desc' },
    });

    // 3. Retourner les tâches
    return tasks.map((task) => ({
      ...task,
      min_budget: task.min_budget.toString(),
      max_budget: task.max_budget.toString(),
    }));
  }
    
  async updateTask(
    offerId: string,
    taskId: string,
    delegatorId: string,
    dto: UpdateTaskDto,
  ) {
    // 1. Vérifier que la tâche existe
    const task = await this.prisma.tasks.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Cette tâche n’existe pas.');
    }

    // 2. Vérifier que la tâche appartient à cette offre
    if (task.offer_id !== offerId) {
      throw new NotFoundException(
        'Cette tâche n’appartient pas à cette offre.',
      );
    }

    // 3. Vérifier que l'offre existe
    const offer = await this.prisma.offers.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException('Cette offre n’existe pas.');
    }

    // 4. Vérifier que l'offre appartient au délégateur connecté
    if (offer.delegator_id !== delegatorId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier une tâche qui ne vous appartient pas.',
      );
    }

    // 5. Préparer les budgets
    const minBudget =
      dto.min_budget !== undefined
        ? BigInt(dto.min_budget)
        : task.min_budget;

    const maxBudget =
      dto.max_budget !== undefined
        ? BigInt(dto.max_budget)
        : task.max_budget;

    // 6. Vérifier la cohérence des budgets
    if (minBudget > maxBudget) {
      throw new BadRequestException(
        'Le budget minimum ne peut pas dépasser le budget maximum.',
      );
    }

    // 7. Modifier uniquement les champs envoyés
    
    const updatedTask = await this.prisma.tasks.update({
      where: { id: taskId },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name.trim(),
        }),
        ...(dto.description !== undefined && {
          description: dto.description.trim(),
        }),
        ...(dto.deadline !== undefined && {
          deadline: new Date(dto.deadline),
        }),
        ...(dto.min_budget !== undefined && {
          min_budget: minBudget,
        }),
        ...(dto.max_budget !== undefined && {
          max_budget: maxBudget,
        }),
        ...(dto.required_level !== undefined && {
          required_level: dto.required_level.trim(),
        }),
        ...(dto.places_count !== undefined && {
          places_count: dto.places_count,
        }),
      },
    });


  // 8. Retourner la tâche modifiée
  return {
    ...updatedTask,
    min_budget: updatedTask.min_budget.toString(),
    max_budget: updatedTask.max_budget.toString(),
  };
}

  async removeTask(
    offerId: string,
    taskId: string,
    delegatorId: string,
  ) {
    // 1. Vérifier que la tâche existe
    const task = await this.prisma.tasks.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Cette tâche n’existe pas.');
    }

    // 2. Vérifier que la tâche appartient à l'offre indiquée
    if (task.offer_id !== offerId) {
      throw new NotFoundException(
        'Cette tâche n’appartient pas à cette offre.',
      );
    }

    // 3. Vérifier que l'offre existe
    const offer = await this.prisma.offers.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException('Cette offre n’existe pas.');
    }

    // 4. Vérifier que le délégateur connecté est propriétaire
    if (offer.delegator_id !== delegatorId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas supprimer une tâche qui ne vous appartient pas.',
      );
    }

    // 5. Supprimer la tâche
    await this.prisma.tasks.delete({
      where: { id: taskId },
    });

    return {
      message: 'La tâche a été supprimée avec succès.',
    };
  }

}
