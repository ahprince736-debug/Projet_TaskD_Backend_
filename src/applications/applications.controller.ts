
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { RejectApplicationDto } from './dto/reject-application.dto.js';
import { AcceptApplicationDto } from './dto/accept-application.dto.js';
import { ApplicationsService } from './applications.service.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';
import { SessionGuard } from '../auth/guards/session/session.guard.js';

@Controller('tasks')
export class ApplicationsController {
  constructor(
    private readonly applicationsService: ApplicationsService,
  ) {}

  @Post(':taskId/applications')
  @UseGuards(SessionGuard)
  async create(
    @Param('taskId') taskId: string,
    @Body() dto: CreateApplicationDto,
    @Req() request: any,
  ) {
    const collaboratorId = request.user.id;

    return this.applicationsService.create(
      taskId,
      collaboratorId,
      dto,
    );
  }


@Get(':taskId/applications')
@UseGuards(SessionGuard)
async findByTask(
  @Param('taskId') taskId: string,
  @Req() request: any,
) {
  const delegatorId = request.user.id;

  return this.applicationsService.findByTask(
    taskId,
    delegatorId,
  );
}

@Post(':taskId/applications/:collaboratorId/accept')
@UseGuards(SessionGuard)
async accept(
  @Param('taskId') taskId: string,
  @Param('collaboratorId') collaboratorId: string,
  @Body() dto: AcceptApplicationDto,
  @Req() request: any,
) {
  const delegatorId = request.user.id;

  return this.applicationsService.accept(
    taskId,
    collaboratorId,
    delegatorId,
    dto,
  );
}

@Post(':taskId/applications/:collaboratorId/reject')
@UseGuards(SessionGuard)
async reject(
  @Param('taskId') taskId: string,
  @Param('collaboratorId') collaboratorId: string,
  @Body() dto: RejectApplicationDto,
  @Req() request: any,
) {
  const delegatorId = request.user.id;

  return this.applicationsService.reject(
    taskId,
    collaboratorId,
    delegatorId,
    dto,
  );
}

@Post(':taskId/applications/withdraw')
@UseGuards(SessionGuard)
async withdraw(
  @Param('taskId') taskId: string,
  @Req() request: any,
) {
  const collaboratorId = request.user.id;

  return this.applicationsService.withdraw(
    taskId,
    collaboratorId,
  );
}

@Get('my-applications')
@UseGuards(SessionGuard)
async findMyApplications(
  @Req() request: any,
) {
  const collaboratorId = request.user.id;

  return this.applicationsService.findMyApplications(
    collaboratorId,
  );
}

}
