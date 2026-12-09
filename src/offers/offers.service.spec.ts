
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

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
}
