import { Injectable, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async findAll(search?: string) {
    const where: any = { deletedAt: null };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.user.findMany({
      where,
      include: { role: true },
    });
  }

  async findOne(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
  }

  async getRoles() {
    return this.prisma.role.findMany();
  }

  async create(data: any) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      if (existingUser.deletedAt) {
        throw new ConflictException('This email is already registered but is in the Recycle Bin. Please restore it or use a different email.');
      }
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: hashedPassword,
        roleId: data.roleId,
        status: 'Active',
      },
    });

    console.log('EMITTING user.created event');
    this.eventEmitter.emit('user.created', { action: 'created', user, actor: data.actor });
    return user;
  }

  async update(id: string, data: any) {
    const updateData: any = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      roleId: data.roleId,
    };

    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: updateData,
    });

    this.eventEmitter.emit('user.updated', { action: 'updated', user, actor: data.actor });
    return user;
  }

  async remove(id: string, isPermanent: boolean, reason?: string, actor?: any) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });

    if (!user) throw new NotFoundException('User not found');

    // Protect Super Admins from being permanently deleted
    if (isPermanent && user.role.name === 'SUPER_ADMIN') {
      throw new ForbiddenException('Super Admin accounts cannot be permanently deleted for safety reasons.');
    }

    if (isPermanent) {
      return await this.prisma.$transaction([
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'User' } }),
        this.prisma.user.delete({ where: { id } }),
      ]);
    }

    const [result] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { deletedAt: new Date(), status: 'Inactive' },
      }),
      this.prisma.softDeleteLog.create({
        data: {
          recordId: id,
          moduleName: 'User',
          deletedById: actor?.userId || 'SYSTEM',
          deleteReason: reason || 'No reason provided',
        },
      }),
    ]);

    this.eventEmitter.emit('user.deleted', { action: 'deleted', user: result, actor });
    return result;
  }

  async removeMany(ids: string[], isPermanent: boolean, reason?: string, actor?: any) {
    if (isPermanent) {
      return await this.prisma.$transaction([
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'User' } }),
        this.prisma.user.deleteMany({ where: { id: { in: ids } } }),
      ]);
    }

    return await this.prisma.$transaction([
      this.prisma.user.updateMany({
        where: { id: { in: ids } },
        data: { deletedAt: new Date(), status: 'Inactive' },
      }),
      this.prisma.softDeleteLog.createMany({
        data: ids.map(id => ({
          recordId: id,
          moduleName: 'User',
          deletedById: actor?.userId || 'SYSTEM',
          deleteReason: reason || 'Bulk deletion',
        })),
      }),
    ]);
  }
}
