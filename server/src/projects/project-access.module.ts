import { Global, Module } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import { ProjectAccess } from './project-access.service.js';

/** What every project-scoped module needs: the access check and the history. */
@Global()
@Module({ providers: [ProjectAccess, ActivityService], exports: [ProjectAccess, ActivityService] })
export class ProjectAccessModule {}
