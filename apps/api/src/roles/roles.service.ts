import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class RolesService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  // Get all active roles with their permissions
  async findAll(search?: string) {
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.role.findMany({
      where,
      include: { permissions: true, _count: { select: { users: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get single role
  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { permissions: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  // Get all permissions grouped by module
  async getAllPermissions() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { action: 'asc' }],
    });

    // Group by module
    const grouped: Record<string, typeof permissions> = {};
    for (const p of permissions) {
      if (!grouped[p.module]) grouped[p.module] = [];
      grouped[p.module].push(p);
    }
    return grouped;
  }

  // Create a new role
  async create(data: { name: string; description?: string; permissionIds: string[] }) {
    const existing = await this.prisma.role.findUnique({ where: { name: data.name } });
    if (existing) {
      if (existing.deletedAt) {
        throw new ConflictException('A role with this name exists in the Recycle Bin. Please restore it or use a different name.');
      }
      throw new ConflictException('A role with this name already exists.');
    }

    const role = await this.prisma.role.create({
      data: {
        name: data.name.toUpperCase().replace(/\s+/g, '_'),
        description: data.description,
        permissions: {
          connect: data.permissionIds.map(id => ({ id })),
        },
      },
      include: { permissions: true },
    });

    console.log('EMITTING role.created event');
    this.eventEmitter.emit('role.created', { action: 'created', role });
    return role;
  }

  // Update an existing role
  async update(id: string, data: { name?: string; description?: string; permissionIds?: string[] }) {
    const existingRole = await this.prisma.role.findUnique({ where: { id } });
    if (!existingRole) throw new NotFoundException('Role not found');
    if (existingRole.name === 'SUPER_ADMIN') throw new BadRequestException('The SUPER_ADMIN role cannot be modified.');

    const updatedRole = await this.prisma.role.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name.toUpperCase().replace(/\s+/g, '_') }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.permissionIds && {
          permissions: {
            set: data.permissionIds.map(id => ({ id })),
          },
        }),
      },
      include: { permissions: true },
    });

    this.eventEmitter.emit('role.updated', { action: 'updated', role: updatedRole });
    return updatedRole;
  }

  // Soft delete a role
  async remove(id: string, reason: string, actor: any) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });
    if (!role) throw new NotFoundException('Role not found');
    if (role.name === 'SUPER_ADMIN') throw new BadRequestException('The SUPER_ADMIN role cannot be deleted.');
    if (role._count.users > 0) throw new BadRequestException(`Cannot delete this role — ${role._count.users} user(s) are currently assigned to it.`);

    const [result] = await this.prisma.$transaction([
      this.prisma.role.update({
        where: { id },
        data: { deletedAt: new Date() },
      }),
      this.prisma.softDeleteLog.create({
        data: {
          recordId: id,
          moduleName: 'Role',
          deletedById: actor?.userId || 'SYSTEM',
          deleteReason: reason,
        },
      }),
    ]);

    this.eventEmitter.emit('role.deleted', { action: 'deleted', role: result, actor });
    return result;
  }

  // Bulk soft delete multiple roles at once
  async removeMany(ids: string[], reason: string, actor: any) {
    const roles = await this.prisma.role.findMany({
      where: { id: { in: ids }, deletedAt: null },
      include: { _count: { select: { users: true } } },
    });

    if (roles.length !== ids.length) {
      throw new NotFoundException('One or more roles not found.');
    }

    // Check for SUPER_ADMIN or roles with users
    for (const role of roles) {
      if (role.name === 'SUPER_ADMIN') throw new BadRequestException('The SUPER_ADMIN role cannot be deleted.');
      if (role._count.users > 0) throw new BadRequestException(`Role "${role.name}" has users assigned and cannot be deleted.`);
    }

    const result = await this.prisma.$transaction([
      this.prisma.role.updateMany({
        where: { id: { in: ids } },
        data: { deletedAt: new Date() },
      }),
      this.prisma.softDeleteLog.createMany({
        data: ids.map(id => ({
          recordId: id,
          moduleName: 'Role',
          deletedById: actor?.userId || 'SYSTEM',
          deleteReason: reason,
        })),
      }),
    ]);

    this.eventEmitter.emit('role.deleted', { action: 'bulk-deleted', roles: result, actor });
    return result;
  }

  // Hard delete a role (from recycle bin)
  async hardDelete(id: string) {
    return this.prisma.$transaction([
      this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Role' } }),
      this.prisma.role.delete({ where: { id } }),
    ]);
  }

  // Restore a soft-deleted role
  async restore(id: string) {
    return this.prisma.$transaction([
      this.prisma.role.update({
        where: { id },
        data: { deletedAt: null },
      }),
      this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Role' } }),
    ]);
  }
}
