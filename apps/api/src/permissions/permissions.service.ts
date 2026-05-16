import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PermissionsService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async findAll(search?: string) {
    const where: any = { deletedAt: null }; // Exclude soft-deleted

    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { module: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const permissions = await this.prisma.permission.findMany({
      where,
      include: { _count: { select: { roles: true } } },
      orderBy: [{ module: 'asc' }, { action: 'asc' }],
    });

    // Group by module
    const grouped: Record<string, any[]> = {};
    for (const p of permissions) {
      if (!grouped[p.module]) grouped[p.module] = [];
      grouped[p.module].push(p);
    }

    return { flat: permissions, grouped };
  }

  async findOne(id: string) {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
      include: { roles: { select: { id: true, name: true } } },
    });
    if (!permission) throw new NotFoundException('Permission not found');
    return permission;
  }

  async getModules() {
    const result = await this.prisma.permission.findMany({
      where: { deletedAt: null },
      select: { module: true },
      distinct: ['module'],
      orderBy: { module: 'asc' },
    });
    return result.map(r => r.module);
  }

  async create(data: { action: string; module: string; description?: string }) {
    const normalizedAction = data.action.toUpperCase().replace(/\s+/g, '_');

    // Check active permissions
    const existing = await this.prisma.permission.findFirst({
      where: { action: normalizedAction, deletedAt: null },
    });
    if (existing) throw new ConflictException('A permission with this action already exists.');

    const permission = await this.prisma.permission.create({
      data: {
        action: normalizedAction,
        module: data.module.trim(),
        description: data.description?.trim(),
      },
    });

    this.eventEmitter.emit('permission.created', { action: 'created', permission });
    return permission;
  }

  async update(id: string, data: { action?: string; module?: string; description?: string }) {
    const permission = await this.prisma.permission.findUnique({ where: { id } });
    if (!permission) throw new NotFoundException('Permission not found');

    const SYSTEM_PERMISSIONS = [
      'VIEW_USERS', 'CREATE_USERS', 'EDIT_USERS', 'DELETE_USERS',
      'VIEW_ROLES', 'CREATE_ROLES', 'EDIT_ROLES', 'DELETE_ROLES',
      'VIEW_PERMISSIONS', 'CREATE_PERMISSIONS', 'EDIT_PERMISSIONS', 'DELETE_PERMISSIONS',
      'VIEW_RECYCLE_BIN', 'RESTORE_RECORDS', 'PERMANENT_DELETE',
    ];

    if (data.action && data.action !== permission.action && SYSTEM_PERMISSIONS.includes(permission.action)) {
      throw new BadRequestException('System permission actions cannot be renamed.');
    }

    const permissionResult = await this.prisma.permission.update({
      where: { id },
      data: {
        ...(data.action && { action: data.action.toUpperCase().replace(/\s+/g, '_') }),
        ...(data.module && { module: data.module.trim() }),
        ...(data.description !== undefined && { description: data.description?.trim() }),
      },
    });

    this.eventEmitter.emit('permission.updated', { action: 'updated', permission: permissionResult });
    return permissionResult;
  }

  // Soft delete — moves to Recycle Bin
  async remove(id: string, reason: string, actor: any) {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
      include: { _count: { select: { roles: true } } },
    });
    if (!permission) throw new NotFoundException('Permission not found');

    const [result] = await this.prisma.$transaction([
      this.prisma.permission.update({
        where: { id },
        data: { deletedAt: new Date() },
      }),
      this.prisma.softDeleteLog.create({
        data: {
          recordId: id,
          moduleName: 'Permission',
          deletedById: actor?.userId || 'SYSTEM',
          deleteReason: reason,
        },
      }),
    ]);

    this.eventEmitter.emit('permission.deleted', { action: 'deleted', permission: result, actor });
    return result;
  }

  // Bulk soft delete
  async removeMany(ids: string[], reason: string, actor: any) {
    const found = await this.prisma.permission.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true },
    });
    if (found.length !== ids.length) {
      throw new NotFoundException('One or more permissions not found.');
    }

    const result = await this.prisma.$transaction([
      this.prisma.permission.updateMany({
        where: { id: { in: ids } },
        data: { deletedAt: new Date() },
      }),
      this.prisma.softDeleteLog.createMany({
        data: ids.map(id => ({
          recordId: id,
          moduleName: 'Permission',
          deletedById: actor?.userId || 'SYSTEM',
          deleteReason: reason,
        })),
      }),
    ]);

    this.eventEmitter.emit('permission.deleted', { action: 'bulk-deleted', permissions: result, actor });
    return result;
  }

  // Hard delete from Recycle Bin
  async hardDelete(id: string) {
    return this.prisma.$transaction([
      this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Permission' } }),
      this.prisma.permission.delete({ where: { id } }),
    ]);
  }

  // Restore from Recycle Bin
  async restore(id: string) {
    return this.prisma.$transaction([
      this.prisma.permission.update({ where: { id }, data: { deletedAt: null } }),
      this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Permission' } }),
    ]);
  }
}
