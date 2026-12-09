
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

import { UpdateCvDto } from './dto/update-cv.dto.js';
import { AddCvSkillDto } from './dto/add-cv-skill.dto.js';
import { UpdateExperienceDto } from './dto/update-experience.dto.js';
import { CreateExperienceDto } from './dto/create-experience.dto.js';
import { SessionGuard } from '../auth/guards/session/session.guard.js';
import { CvService } from './cv.service.js';
import { CreateCvDto } from './dto/create-cv.dto.js';

@Controller('cv')
@UseGuards(SessionGuard)
export class CvController {
  constructor(private readonly cvService: CvService) {}

  // Créer un CV
  @Post()
  create(@Req() req: any, @Body() dto: CreateCvDto) {
    return this.cvService.create(req.user.id, dto);
  }

  // Créer une expérience professionnelle
  @Post('experiences')
  createExperience(
    @Req() req: any,
    @Body() dto: CreateExperienceDto,
  ) {
    return this.cvService.createExperience(req.user.id, dto);
  }

  // Récupérer ses expériences professionnelles
  @Get('experiences')
  findMyExperiences(@Req() req: any) {
    return this.cvService.findMyExperiences(req.user.id);
  }

  // Modifier une expérience professionnelle
  @Patch('experiences/:experienceId')
  updateExperience(
    @Req() req: any,
    @Param('experienceId') experienceId: string,
    @Body() dto: UpdateExperienceDto,
  ) {
    return this.cvService.updateExperience(
      req.user.id,
      experienceId,
      dto,
    );
  }

  // Supprimer une expérience professionnelle
  @Delete('experiences/:experienceId')
  deleteExperience(
    @Req() req: any,
    @Param('experienceId') experienceId: string,
  ) {
    return this.cvService.deleteExperience(
      req.user.id,
      experienceId,
    );
  }

  // Ajouter une compétence au CV
  @Post('skills')
  addSkill(
    @Req() req: any,
    @Body() dto: AddCvSkillDto,
  ) {
    return this.cvService.addSkill(req.user.id, dto);
  }

  // Récupérer ses compétences
  @Get('skills')
  findMySkills(@Req() req: any) {
    return this.cvService.findMySkills(req.user.id);
  }

  // Supprimer une compétence du CV
  @Delete('skills/:skillId')
  removeSkill(
    @Req() req: any,
    @Param('skillId') skillId: string,
  ) {
    return this.cvService.removeSkill(req.user.id, skillId);
  }

  // Récupérer la liste des compétences disponibles
  @Get('available-skills')
  findAvailableSkills() {
    return this.cvService.findAvailableSkills();
  }

  // Récupérer son CV complet
  @Get('me')
  findMyCv(@Req() req: any) {
    return this.cvService.findMyCv(req.user.id);
  }

  // Modifier son CV
  @Patch('me')
  updateMyCv(
    @Req() req: any,
    @Body() dto: UpdateCvDto,
  ) {
    return this.cvService.updateMyCv(req.user.id, dto);
  }

  // Supprimer son CV
  @Delete('me')
  deleteMyCv(@Req() req: any) {
    return this.cvService.deleteMyCv(req.user.id);
  }
}
