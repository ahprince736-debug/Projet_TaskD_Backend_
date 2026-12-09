
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

import { CreateCvDto } from './dto/create-cv.dto.js';
import { UpdateCvDto } from './dto/update-cv.dto.js';
import { CreateExperienceDto } from './dto/create-experience.dto.js';
import { UpdateExperienceDto } from './dto/update-experience.dto.js';
import { AddCvSkillDto } from './dto/add-cv-skill.dto.js';

@Injectable()
export class CvService {
  constructor(private readonly prisma: PrismaService) {}

  // Créer le CV du collaborateur connecté
  async create(userId: string, dto: CreateCvDto) {
    const collaborator = await this.prisma.collaborators.findUnique({
      where: {
        user_id: userId,
      },
    });

    if (!collaborator) {
      throw new NotFoundException(
        'Collaborateur introuvable.',
      );
    }

    const existingCv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (existingCv) {
      throw new ConflictException(
        'Tu possèdes déjà un CV.',
      );
    }

    return this.prisma.cvs.create({
      data: {
        function: dto.function.trim(),
        biography: dto.biography?.trim() ?? null,
        collaborator_id: userId,
      },
    });
  }

  // Ajouter une expérience professionnelle
  async createExperience(
    userId: string,
    dto: CreateExperienceDto,
  ) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException(
        'CV introuvable. Crée d’abord ton CV.',
      );
    }

    return this.prisma.experiences.create({
      data: {
        name: dto.name.trim(),
        start_date: new Date(dto.start_date),
        end_date: dto.end_date
          ? new Date(dto.end_date)
          : null,
        activity: dto.activity?.trim() ?? null,
        cv_id: cv.id,
      },
    });
  }

  // Récupérer les expériences du collaborateur connecté
  async findMyExperiences(userId: string) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    return this.prisma.experiences.findMany({
      where: {
        cv_id: cv.id,
      },
      orderBy: {
        start_date: 'desc',
      },
    });
  }

  // Modifier une expérience professionnelle
  async updateExperience(
    userId: string,
    experienceId: string,
    dto: UpdateExperienceDto,
  ) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    const experience =
      await this.prisma.experiences.findUnique({
        where: {
          id: experienceId,
        },
      });

    if (!experience || experience.cv_id !== cv.id) {
      throw new NotFoundException(
        'Expérience introuvable.',
      );
    }

    return this.prisma.experiences.update({
      where: {
        id: experienceId,
      },
      data: {
        name: dto.name?.trim(),
        start_date: dto.start_date
          ? new Date(dto.start_date)
          : undefined,

        // undefined : ne pas modifier la date
        // null      : supprimer la date de fin
        // date      : enregistrer la nouvelle date
        end_date:
          dto.end_date === null
            ? null
            : dto.end_date
              ? new Date(dto.end_date)
              : undefined,

        activity: dto.activity?.trim(),
      },
    });
  }

  // Supprimer une expérience professionnelle
  async deleteExperience(
    userId: string,
    experienceId: string,
  ) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    const experience =
      await this.prisma.experiences.findUnique({
        where: {
          id: experienceId,
        },
      });

    if (!experience || experience.cv_id !== cv.id) {
      throw new NotFoundException(
        'Expérience introuvable.',
      );
    }

    return this.prisma.experiences.delete({
      where: {
        id: experienceId,
      },
    });
  }

  // Ajouter une compétence au CV
  async addSkill(
    userId: string,
    dto: AddCvSkillDto,
  ) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    const skill = await this.prisma.skills.findUnique({
      where: {
        id: dto.skill_id,
      },
    });

    if (!skill) {
      throw new NotFoundException(
        'Compétence introuvable.',
      );
    }

    const existingCvSkill =
      await this.prisma.cv_skills.findUnique({
        where: {
          cv_id_skill_id: {
            cv_id: cv.id,
            skill_id: dto.skill_id,
          },
        },
      });

    if (existingCvSkill) {
      throw new ConflictException(
        'Cette compétence est déjà présente dans ton CV.',
      );
    }

    return this.prisma.cv_skills.create({
      data: {
        cv_id: cv.id,
        skill_id: dto.skill_id,
        function: dto.function?.trim() ?? null,
      },
      include: {
        skills: true,
      },
    });
  }

  // Récupérer les compétences du CV
  async findMySkills(userId: string) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    return this.prisma.cv_skills.findMany({
      where: {
        cv_id: cv.id,
      },
      include: {
        skills: true,
      },
    });
  }

  // Retirer une compétence du CV
  async removeSkill(
    userId: string,
    skillId: string,
  ) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    const cvSkill =
      await this.prisma.cv_skills.findUnique({
        where: {
          cv_id_skill_id: {
            cv_id: cv.id,
            skill_id: skillId,
          },
        },
      });

    if (!cvSkill) {
      throw new NotFoundException(
        'Cette compétence n’est pas présente dans ton CV.',
      );
    }

    return this.prisma.cv_skills.delete({
      where: {
        cv_id_skill_id: {
          cv_id: cv.id,
          skill_id: skillId,
        },
      },
    });
  }

  // Récupérer le CV complet du collaborateur
  async findMyCv(userId: string) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
      include: {
        experiences: {
          orderBy: {
            start_date: 'desc',
          },
        },
        cv_skills: {
          include: {
            skills: true,
          },
        },
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    return cv;
  }

  // Modifier les informations générales du CV
  async updateMyCv(
    userId: string,
    dto: UpdateCvDto,
  ) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    return this.prisma.cvs.update({
      where: {
        id: cv.id,
      },
      data: {
          function: dto.function?.trim(),
          biography:
            dto.biography === null
              ? null
              : dto.biography?.trim(),
},
    });
  }

  // Supprimer le CV du collaborateur
  async deleteMyCv(userId: string) {
    const cv = await this.prisma.cvs.findUnique({
      where: {
        collaborator_id: userId,
      },
    });

    if (!cv) {
      throw new NotFoundException('CV introuvable.');
    }

    return this.prisma.cvs.delete({
      where: {
        id: cv.id,
      },
    });
  }

  // Récupérer la liste des compétences disponibles
  async findAvailableSkills() {
    return this.prisma.skills.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }
}
