

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { UpdateTaskDto } from './dto/update-task.dto.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { OffersService } from './offers.service.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';
import { UpdateOfferDto } from './dto/update-offer.dto.js';
import { SessionGuard } from '../auth/guards/session/session.guard.js';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post()
  @UseGuards(SessionGuard)
  async create(@Body() dto: CreateOfferDto, @Req() request: any) {
    const delegatorId = request.user.id;

    return this.offersService.create(dto, delegatorId);
  }

  @Get('my-offers')
  @UseGuards(SessionGuard)
  async findMyOffers(@Req() request: any) {
    const delegatorId = request.user.id;

    return this.offersService.findMyOffers(delegatorId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.offersService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(SessionGuard)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateOfferDto,
    @Req() request: any,
  ) {
    const delegatorId = request.user.id;

    return this.offersService.update(id, delegatorId, dto);
  }

  @Delete(':id')
  @UseGuards(SessionGuard)
  async remove(@Param('id') id: string, @Req() request: any) {
    const delegatorId = request.user.id;

    return this.offersService.remove(id, delegatorId);
  }


  @Post(':offerId/tasks')
  @UseGuards(SessionGuard)
  async createTask(
    @Param('offerId') offerId: string,
    @Body() dto: CreateTaskDto,
    @Req() request: any,
  ) {
    const delegatorId = request.user.id;

    return this.offersService.createTask(
      offerId,
      delegatorId,
      dto,
    );
  }

  @Get(':offerId/tasks')
  async findTasksByOffer(
    @Param('offerId') offerId: string,
  ) {
    return this.offersService.findTasksByOffer(offerId);
  }

  @Patch(':offerId/tasks/:taskId')
  @UseGuards(SessionGuard)
  async updateTask(
    @Param('offerId') offerId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
    @Req() request: any,
  ) {
    const delegatorId = request.user.id;

    return this.offersService.updateTask(
      offerId,
      taskId,
      delegatorId,
      dto,
    );
  }

  @Delete(':offerId/tasks/:taskId')
  @UseGuards(SessionGuard)
  async removeTask(
    @Param('offerId') offerId: string,
    @Param('taskId') taskId: string,
    @Req() request: any,
  ) {
    const delegatorId = request.user.id;

    return this.offersService.removeTask(
      offerId,
      taskId,
      delegatorId,
    );
  }

}
