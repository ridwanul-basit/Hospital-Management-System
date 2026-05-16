import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @Permissions('VIEW_USERS')
  async findAll(@Query('search') search?: string) {
    return this.usersService.findAll(search);
  }

  @Get('roles')
  async getRoles() {
    return this.usersService.getRoles();
  }

  @Get(':id')
  @Permissions('VIEW_USERS')
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  @Permissions('CREATE_USERS')
  async create(@Body() body: any, @Request() req: any) {
    return this.usersService.create({ ...body, actor: req.user });
  }

  @Patch(':id')
  @Permissions('EDIT_USERS')
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    return this.usersService.update(id, { ...body, actor: req.user });
  }

  @Delete(':id')
  @Permissions('DELETE_USERS')
  async remove(
    @Param('id') id: string, 
    @Query('type') type: 'SD' | 'PD',
    @Query('reason') reason: string,
    @Request() req: any
  ) {
    const isPermanent = type === 'PD';
    
    // Strict Backend Guard: Only Super Admins can perform Permanent Deletion
    if (isPermanent && req.user?.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admins are authorized to perform permanent deletions.');
    }

    return this.usersService.remove(id, isPermanent, reason, req.user);
  }

  @Delete('bulk/delete')
  @Permissions('DELETE_USERS')
  async removeMany(
    @Body('ids') ids: string[],
    @Query('type') type: 'SD' | 'PD',
    @Query('reason') reason: string,
    @Request() req: any
  ) {
    const isPermanent = type === 'PD';
    if (isPermanent && req.user?.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admins are authorized to perform bulk permanent deletions.');
    }
    return this.usersService.removeMany(ids, isPermanent, reason, req.user);
  }
}
