import { Controller, Get, Param, Query } from '@nestjs/common';
import { type CurrentUser, type OverviewQuery, overviewQuerySchema } from '@bdg/contracts';
import { ActivityService } from '../activity/activity.service.js';
import { User } from '../auth/auth.guard.js';
import { uuid, ZodPipe } from '../common/zod.pipe.js';
import { OverviewService } from './overview.service.js';

@Controller()
export class OverviewController {
  constructor(
    private readonly overview: OverviewService,
    private readonly activity: ActivityService,
  ) {}

  @Get('overview')
  get(@User() user: CurrentUser, @Query(new ZodPipe(overviewQuerySchema)) query: OverviewQuery) {
    return this.overview.get(user.id, query.today);
  }

  @Get('projects/:id/activity')
  projectActivity(@User() user: CurrentUser, @Param('id', uuid) id: string) {
    return this.activity.listForProject(user.id, id);
  }
}
