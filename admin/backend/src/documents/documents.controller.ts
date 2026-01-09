import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { DocumentsService } from './documents.service';
import { PermissionsGuard } from '../sucurity-guards/guards/permissions.guard';
import { Permissions } from '../sucurity-guards/guards/decorators/permissions.decorator';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@ApiTags('documents')
@Controller('documents')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) { }

  // Upload document // document.upload
  // POST /documents/upload
  @Post('upload')
  @Permissions(PERMISSIONS.DOCUMENT_UPLOAD)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
    }),
  )
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a document file' })
  @ApiResponse({
    status: 201,
    description: 'Document successfully uploaded',
    schema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          example: 'https://storage.example.com/documents/abc123.pdf',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({
    status: 413,
    description: 'Payload too large - file exceeds size limit',
  })
  async uploadDocument(@UploadedFile() file: Express.Multer.File) {
    const url = await this.documentsService.uploadImageDocument(file);
    return { url };
  }
}
