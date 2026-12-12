import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { type CostEntryInput, costEntrySchema, type CurrentUser } from '@bdg/contracts';
import { User } from '../auth/auth.guard.js';
import { uuid, ZodPipe } from '../common/zod.pipe.js';
import { CostsService } from './costs.service.js';

@Controller('projects/:projectId/costs')
export class CostsController {
  constructor(private readonly costs: CostsService) {}

  @Get()
  list(@User() user: CurrentUser, @Param('projectId', uuid) projectId: string) {
    return this.costs.list(user.id, projectId);
  }

  @Get('summary')
  summary(@User() user: CurrentUser, @Param('projectId', uuid) projectId: string) {
    return this.costs.summary(user.id, projectId);
  }

  @Post()
  create(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Body(new ZodPipe(costEntrySchema)) input: CostEntryInput,
  ) {
    return this.costs.create(user.id, projectId, input);
  }

  @Put(':id')
  update(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(costEntrySchema)) input: CostEntryInput,
  ) {
    return this.costs.update(user.id, projectId, id, input);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.costs.remove(user.id, projectId, id);
  }
}
