import { Controller, Get, Post, Delete, Param, UseGuards, Body } from '@nestjs/common';
import { RecycleBinService } from './recycle-bin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Permissions } from '../auth/permissions.decorator';

@Controller('recycle-bin')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RecycleBinController {
  constructor(private recycleBinService: RecycleBinService) {}

  @Get(':moduleName')
  @Permissions('VIEW_RECYCLE_BIN')
  async getDeletedRecords(@Param('moduleName') moduleName: string) {
    return this.recycleBinService.getDeletedRecords(moduleName);
  }

  @Post('restore/:moduleName/:id')
  @Permissions('RESTORE_RECORDS')
  async restoreRecord(@Param('moduleName') moduleName: string, @Param('id') id: string) {
    return this.recycleBinService.restoreRecord(moduleName, id);
  }

  @Post('bulk-restore/:moduleName')
  @Permissions('RESTORE_RECORDS')
  async restoreMany(@Param('moduleName') moduleName: string, @Body('ids') ids: string[]) {
    return this.recycleBinService.restoreMany(moduleName, ids);
  }

  @Delete('hard-delete/:moduleName/:id')
  @Permissions('PERMANENT_DELETE')
  async hardDeleteRecord(@Param('moduleName') moduleName: string, @Param('id') id: string) {
    return this.recycleBinService.hardDeleteRecord(moduleName, id);
  }

  @Delete('hard-delete-many/:moduleName')
  @Permissions('PERMANENT_DELETE')
  async hardDeleteMany(@Param('moduleName') moduleName: string, @Body('ids') ids: string[]) {
    return this.recycleBinService.hardDeleteMany(moduleName, ids);
  }
}
