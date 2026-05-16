import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('permissions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PermissionsController {
  constructor(private permissionsService: PermissionsService) {}

  @Get()
  @Permissions('VIEW_PERMISSIONS')
  async findAll(@Query('search') search?: string) {
    return this.permissionsService.findAll(search);
  }

  @Get('modules')
  @Permissions('VIEW_PERMISSIONS')
  async getModules() {
    return this.permissionsService.getModules();
  }

  @Get(':id')
  @Permissions('VIEW_PERMISSIONS')
  async findOne(@Param('id') id: string) {
    return this.permissionsService.findOne(id);
  }

  @Post()
  @Permissions('CREATE_PERMISSIONS')
  async create(
    @Body() body: { action: string; module: string; description?: string },
    @Request() req: any,
  ) {
    return this.permissionsService.create({ ...body, actor: req.user } as any);
  }

  @Patch(':id')
  @Permissions('EDIT_PERMISSIONS')
  async update(
    @Param('id') id: string,
    @Body() body: { action?: string; module?: string; description?: string },
    @Request() req: any,
  ) {
    return this.permissionsService.update(id, { ...body, actor: req.user } as any);
  }

  // Soft delete (SD) — moves to Recycle Bin
  @Delete(':id')
  @Permissions('DELETE_PERMISSIONS')
  async remove(
    @Param('id') id: string,
    @Query('reason') reason: string,
    @Request() req: any,
  ) {
    return this.permissionsService.remove(id, reason || 'No reason provided', req.user);
  }

  // Bulk soft delete
  @Delete('bulk/delete')
  @Permissions('DELETE_PERMISSIONS')
  async removeMany(
    @Body('ids') ids: string[],
    @Query('reason') reason: string,
    @Request() req: any,
  ) {
    return this.permissionsService.removeMany(ids, reason || 'Bulk deletion', req.user);
  }
}
