import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import {
  type CommentInput,
  commentSchema,
  type CurrentUser,
  type DependenciesInput,
  dependenciesSchema,
  type MilestoneInput,
  milestoneSchema,
  type StageInput,
  type StageOrder,
  stageOrderSchema,
  stageSchema,
  type TaskInput,
  taskSchema,
  type TaskStatusInput,
  taskStatusSchema,
  type TimeEntryInput,
  timeEntrySchema,
} from '@bdg/contracts';
import { User } from '../auth/auth.guard.js';
import { uuid, ZodPipe } from '../common/zod.pipe.js';
import { MilestonesService } from './milestones.service.js';
import { StagesService } from './stages.service.js';
import { TasksService } from './tasks.service.js';

@Controller('projects/:projectId/stages')
export class StagesController {
  constructor(private readonly stages: StagesService) {}

  @Get()
  list(@User() user: CurrentUser, @Param('projectId', uuid) projectId: string) {
    return this.stages.list(user.id, projectId);
  }

  @Post()
  create(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Body(new ZodPipe(stageSchema)) input: StageInput,
  ) {
    return this.stages.create(user.id, projectId, input);
  }

  // Must precede ':id', which would otherwise capture "order".
  @Put('order')
  reorder(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Body(new ZodPipe(stageOrderSchema)) input: StageOrder,
  ) {
    return this.stages.reorder(user.id, projectId, input);
  }

  @Put(':id')
  update(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(stageSchema)) input: StageInput,
  ) {
    return this.stages.update(user.id, projectId, id, input);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.stages.remove(user.id, projectId, id);
  }
}

@Controller('projects/:projectId/tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  list(@User() user: CurrentUser, @Param('projectId', uuid) projectId: string) {
    return this.tasks.list(user.id, projectId);
  }

  @Post()
  create(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Body(new ZodPipe(taskSchema)) input: TaskInput,
  ) {
    return this.tasks.create(user.id, projectId, input);
  }

  @Put(':id')
  update(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(taskSchema)) input: TaskInput,
  ) {
    return this.tasks.update(user.id, projectId, id, input);
  }

  @Put(':id/status')
  setStatus(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(taskStatusSchema)) { status }: TaskStatusInput,
  ) {
    return this.tasks.setStatus(user.id, projectId, id, status);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.tasks.remove(user.id, projectId, id);
  }

  @Put(':id/dependencies')
  setDependencies(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(dependenciesSchema)) { prerequisiteIds }: DependenciesInput,
  ) {
    return this.tasks.setDependencies(user.id, projectId, id, prerequisiteIds);
  }

  @Get(':id/comments')
  comments(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.tasks.comments(user.id, projectId, id);
  }

  @HttpCode(204)
  @Post(':id/comments')
  addComment(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(commentSchema)) { body }: CommentInput,
  ) {
    return this.tasks.addComment(user.id, projectId, id, body);
  }

  @HttpCode(204)
  @Delete(':id/comments/:commentId')
  removeComment(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Param('commentId', uuid) commentId: string,
  ) {
    return this.tasks.removeComment(user.id, projectId, id, commentId);
  }

  @Get(':id/time')
  timeEntries(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.tasks.timeEntries(user.id, projectId, id);
  }

  @HttpCode(204)
  @Post(':id/time')
  addTime(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(timeEntrySchema)) input: TimeEntryInput,
  ) {
    return this.tasks.addTime(user.id, projectId, id, input);
  }

  @HttpCode(204)
  @Delete(':id/time/:entryId')
  removeTime(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Param('entryId', uuid) entryId: string,
  ) {
    return this.tasks.removeTime(user.id, projectId, id, entryId);
  }
}

@Controller('projects/:projectId/milestones')
export class MilestonesController {
  constructor(private readonly milestones: MilestonesService) {}

  @Get()
  list(@User() user: CurrentUser, @Param('projectId', uuid) projectId: string) {
    return this.milestones.list(user.id, projectId);
  }

  @Post()
  create(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Body(new ZodPipe(milestoneSchema)) input: MilestoneInput,
  ) {
    return this.milestones.create(user.id, projectId, input);
  }

  @Put(':id')
  update(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(milestoneSchema)) input: MilestoneInput,
  ) {
    return this.milestones.update(user.id, projectId, id, input);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.milestones.remove(user.id, projectId, id);
  }
}
