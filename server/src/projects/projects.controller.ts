import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import {
  type CurrentUser,
  type ProjectInput,
  type ProjectQuery,
  projectQuerySchema,
  projectSchema,
} from '@bdg/contracts';
import { User } from '../auth/auth.guard.js';
import { uuid, ZodPipe } from '../common/zod.pipe.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@User() user: CurrentUser, @Query(new ZodPipe(projectQuerySchema)) query: ProjectQuery) {
    return this.projects.list(user.id, query);
  }

  @Post()
  create(@User() user: CurrentUser, @Body(new ZodPipe(projectSchema)) input: ProjectInput) {
    return this.projects.create(user.id, input);
  }

  @Get(':id')
  get(@User() user: CurrentUser, @Param('id', uuid) id: string) {
    return this.projects.get(user.id, id);
  }

  @Put(':id')
  update(
    @User() user: CurrentUser,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(projectSchema)) input: ProjectInput,
  ) {
    return this.projects.update(user.id, id, input);
  }

  @HttpCode(200)
  @Post(':id/archive')
  archive(@User() user: CurrentUser, @Param('id', uuid) id: string) {
    return this.projects.setArchived(user.id, id, true);
  }

  @HttpCode(200)
  @Post(':id/unarchive')
  unarchive(@User() user: CurrentUser, @Param('id', uuid) id: string) {
    return this.projects.setArchived(user.id, id, false);
  }

  @Get(':id/members')
  members(@User() user: CurrentUser, @Param('id', uuid) id: string) {
    return this.projects.members(user.id, id);
  }
}
