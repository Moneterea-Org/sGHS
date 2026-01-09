import {
  Controller,
  Get,
  Body,
  Param,
  UseGuards,
  Req,
  Patch,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { type Request } from 'express';
import { usersListItemDto, UsersResponseDto } from './dto/users.dto';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import { ClientService } from './client.service';

@ApiTags('clients')
@Controller('clients')
@ApiBearerAuth()
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  // IMPORTANT: Base routes must come BEFORE parameterized routes

  // Get all clients // client.read
  // GET /staff/clients
  @Get()
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @Permissions(PERMISSIONS.CLIENT_READ)
  @ApiOperation({ summary: 'Get all clients' })
  @ApiResponse({
    status: 200,
    description: 'List of all clients',
    type: [usersListItemDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async findAll() {
    console.log('Fetching all clients');
    return this.clientService.findAll();
  }

  // Activate user account by ID // client.activate
  // PATCH /staff/clients/:clientId/activate
  @Patch(':clientId/activate')
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @Permissions(PERMISSIONS.CLIENT_ACTIVATE)
  @ApiOperation({ summary: 'Activate user by ID' })
  @ApiResponse({
    status: 200,
    description: 'User successfully activated',
    type: UsersResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - user already active',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async activateUserAccount(
    @Param('clientId') clientId: string,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<UsersResponseDto> {
    const activatedBy = req.user?.sub;

    if (!activatedBy) {
      throw new BadRequestException('User authentication required.');
    }
    return this.clientService.activateUserAccount(clientId, activatedBy, req);
  }

  // Deactivate user by ID // client.deactivate
  // PATCH /staff/clients/:clientId/deactivate
  @Patch(':clientId/deactivate')
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @Permissions(PERMISSIONS.CLIENT_DEACTIVATE)
  @HttpCode(204)
  @ApiOperation({ summary: 'Deactivate user by ID' })
  @ApiResponse({
    status: 204,
    description: 'User successfully deactivated',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deactivateUserAccount(
    @Param('clientId') clientId: string,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<void> {
    const deactivatedBy = req.user?.sub;

    if (!deactivatedBy) {
      throw new BadRequestException('User authentication required.');
    }
    return this.clientService.deactivateUserAccount(
      clientId,
      deactivatedBy,
      req,
    );
  }

  // Get single client account by ID // client.read_one
  // GET /staff/clients/:clientId
  // IMPORTANT: This MUST come LAST because :clientId catches everything
  @Get(':clientId')
  @UseGuards(SessionAuthGuard, PermissionsGuard)
  @Permissions(PERMISSIONS.CLIENT_READ_ONE)
  @ApiOperation({ summary: 'Get client by ID' })
  @ApiResponse({
    status: 200,
    description: 'Client details',
    type: UsersResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(@Param('clientId') client: string) {
    return this.clientService.findOne(client);
  }
}
