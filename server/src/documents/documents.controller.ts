import {
  Body,
  type CanActivate,
  Controller,
  Delete,
  type ExecutionContext,
  Get,
  HttpCode,
  Injectable,
  Param,
  Post,
  Put,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  type CurrentUser,
  type DocumentInput,
  documentSchema,
  MAX_FILE_BYTES,
} from '@bdg/contracts';
import { User } from '../auth/auth.guard.js';
import { contentDisposition } from '../common/content-disposition.js';
import { uuid, ZodPipe } from '../common/zod.pipe.js';
import { ProjectAccess } from '../projects/project-access.service.js';
import { DocumentsService } from './documents.service.js';
import { incomingDir } from './file-store.js';

/** Guards run before the upload is read, so outsiders cannot fill the disk. */
@Injectable()
class CanUpload implements CanActivate {
  constructor(private readonly access: ProjectAccess) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ user: CurrentUser; params: { projectId: string } }>();
    await this.access.canEdit(request.user.id, uuid.transform(request.params.projectId));
    return true;
  }
}

@Controller('projects/:projectId/documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list(@User() user: CurrentUser, @Param('projectId', uuid) projectId: string) {
    return this.documents.list(user.id, projectId);
  }

  @UseGuards(CanUpload)
  @UseInterceptors(
    FileInterceptor('file', {
      dest: incomingDir,
      limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 10, fieldSize: 10_000 },
    }),
  )
  @Post()
  create(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    // Validated by the service, which must clean up the file when the fields are invalid.
    @Body() body: unknown,
  ) {
    return this.documents.create(user.id, projectId, file, body);
  }

  @Put(':id')
  update(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(documentSchema)) input: DocumentInput,
  ) {
    return this.documents.update(user.id, projectId, id, input);
  }

  @Get(':id/content')
  async content(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    const { stream, type, filename } = await this.documents.content(user.id, projectId, id);
    return new StreamableFile(stream, { type, disposition: contentDisposition(filename) });
  }

  @HttpCode(204)
  @Delete(':id')
  remove(
    @User() user: CurrentUser,
    @Param('projectId', uuid) projectId: string,
    @Param('id', uuid) id: string,
  ) {
    return this.documents.remove(user.id, projectId, id);
  }
}
