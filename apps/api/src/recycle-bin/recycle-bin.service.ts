import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RecycleBinService {
  constructor(private prisma: PrismaService) {}

  private async getDeletedWithLogs(
    module: string,
    records: any[],
    labelFn: (r: any) => string,
  ) {
    if (records.length === 0) return [];

    const ids = records.map(r => r.id);
    const logs = await this.prisma.softDeleteLog.findMany({
      where: { moduleName: module, recordId: { in: ids } },
    });
    const logMap = new Map(logs.map(l => [l.recordId, l]));

    return records.map(r => {
      const log = logMap.get(r.id);
      return {
        ...r,
        label: labelFn(r),
        deleteReason: log?.deleteReason || 'No reason provided',
        deletedAt: r.deletedAt,
      };
    });
  }

  async getDeletedRecords(moduleName: string) {
    if (moduleName === 'User') {
      const records = await this.prisma.user.findMany({
        where: { deletedAt: { not: null } },
        include: { role: true },
      });
      return this.getDeletedWithLogs('User', records, r => `${r.firstName || ''} ${r.lastName || ''}`.trim() || r.email);
    }

    if (moduleName === 'Role') {
      const records = await this.prisma.role.findMany({
        where: { deletedAt: { not: null } },
      });
      return this.getDeletedWithLogs('Role', records, r => r.name);
    }

    if (moduleName === 'Permission') {
      const records = await this.prisma.permission.findMany({
        where: { deletedAt: { not: null } },
      });
      return this.getDeletedWithLogs('Permission', records, r => `${r.action} (${r.module})`);
    }

    return [];
  }

  async restoreRecord(moduleName: string, id: string) {
    if (moduleName === 'User') {
      await this.prisma.$transaction([
        this.prisma.user.update({ where: { id }, data: { deletedAt: null, status: 'Active' } }),
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'User' } }),
      ]);
    }
    if (moduleName === 'Role') {
      await this.prisma.$transaction([
        this.prisma.role.update({ where: { id }, data: { deletedAt: null } }),
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Role' } }),
      ]);
    }
    if (moduleName === 'Permission') {
      await this.prisma.$transaction([
        this.prisma.permission.update({ where: { id }, data: { deletedAt: null } }),
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Permission' } }),
      ]);
    }
    return { success: true };
  }

  async restoreMany(moduleName: string, ids: string[]) {
    if (moduleName === 'User') {
      await this.prisma.$transaction([
        this.prisma.user.updateMany({ where: { id: { in: ids } }, data: { deletedAt: null, status: 'Active' } }),
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'User' } }),
      ]);
    }
    if (moduleName === 'Role') {
      await this.prisma.$transaction([
        this.prisma.role.updateMany({ where: { id: { in: ids } }, data: { deletedAt: null } }),
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'Role' } }),
      ]);
    }
    if (moduleName === 'Permission') {
      await this.prisma.$transaction([
        this.prisma.permission.updateMany({ where: { id: { in: ids } }, data: { deletedAt: null } }),
        this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'Permission' } }),
      ]);
    }
    return { success: true };
  }

  async hardDeleteRecord(moduleName: string, id: string) {
    try {
      if (moduleName === 'User') {
        await this.prisma.$transaction([
          this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'User' } }),
          this.prisma.user.delete({ where: { id } }),
        ]);
      }
      if (moduleName === 'Role') {
        await this.prisma.$transaction([
          this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Role' } }),
          this.prisma.role.delete({ where: { id } }),
        ]);
      }
      if (moduleName === 'Permission') {
        await this.prisma.$transaction([
          this.prisma.softDeleteLog.deleteMany({ where: { recordId: id, moduleName: 'Permission' } }),
          this.prisma.permission.delete({ where: { id } }),
        ]);
      }
      return { success: true };
    } catch (error) {
      console.error(`Error hard deleting ${moduleName}:`, error);
      throw error;
    }
  }

  async hardDeleteMany(moduleName: string, ids: string[]) {
    try {
      if (moduleName === 'User') {
        await this.prisma.$transaction([
          this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'User' } }),
          this.prisma.user.deleteMany({ where: { id: { in: ids } } }),
        ]);
      }
      if (moduleName === 'Role') {
        await this.prisma.$transaction([
          this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'Role' } }),
          this.prisma.role.deleteMany({ where: { id: { in: ids } } }),
        ]);
      }
      if (moduleName === 'Permission') {
        await this.prisma.$transaction([
          this.prisma.softDeleteLog.deleteMany({ where: { recordId: { in: ids }, moduleName: 'Permission' } }),
          this.prisma.permission.deleteMany({ where: { id: { in: ids } } }),
        ]);
      }
      return { success: true };
    } catch (error) {
      console.error(`Error bulk hard deleting ${moduleName}:`, error);
      throw error;
    }
  }
}
