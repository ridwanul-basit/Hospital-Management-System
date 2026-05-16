import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private rolesService: RolesService) {}

  @Get()
  @Permissions('VIEW_ROLES')
  async findAll(@Query('search') search?: string) {
    return this.rolesService.findAll(search);
  }

  @Get('permissions')
  @Permissions('VIEW_ROLES')
  async getAllPermissions() {
    return this.rolesService.getAllPermissions();
  }

  @Get(':id')
  @Permissions('VIEW_ROLES')
  async findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @Permissions('CREATE_ROLES')
  async create(
    @Body() body: { name: string; description?: string; permissionIds: string[] },
    @Request() req: any,
  ) {
    return this.rolesService.create({ ...body, actor: req.user } as any);
  }

  @Patch(':id')
  @Permissions('EDIT_ROLES')
  async update(
    @Param('id') id: string,
    @Body() body: { name?: string; description?: string; permissionIds?: string[] },
    @Request() req: any,
  ) {
    return this.rolesService.update(id, { ...body, actor: req.user } as any);
  }

  @Delete(':id')
  @Permissions('DELETE_ROLES')
  async remove(
    @Param('id') id: string,
    @Query('reason') reason: string,
    @Request() req: any,
  ) {
    return this.rolesService.remove(id, reason || 'No reason provided', req.user);
  }

  @Delete('bulk/delete')
  @Permissions('DELETE_ROLES')
  async removeMany(
    @Body('ids') ids: string[],
    @Query('reason') reason: string,
    @Request() req: any,
  ) {
    return this.rolesService.removeMany(ids, reason || 'Bulk deletion', req.user);
  }
}
