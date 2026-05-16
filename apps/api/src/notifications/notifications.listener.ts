import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsListener {
  private logger = new Logger('NotificationsListener');

  constructor(
    private notificationsService: NotificationsService,
    private prisma: PrismaService,
  ) {}

  @OnEvent('user.*')
  async handleUserEvent(payload: any) {
    const { action, user, actor } = payload;
    
    // Determine which roles should get this notification
    // For now, always notify SUPER_ADMIN
    const targetRoles = ['SUPER_ADMIN'];

    await this.notificationsService.createNotification({
      type: `USER_${action.toUpperCase()}`,
      title: 'User Management Update',
      message: `User "${user.email}" was ${action} by ${actor?.email || 'System'} (${actor?.role || 'Unknown Role'}).`,
      targetRoles,
    });
  }

  @OnEvent('role.*')
  async handleRoleEvent(payload: any) {
    const { action, role, actor } = payload;
    const targetRoles = ['SUPER_ADMIN'];

    await this.notificationsService.createNotification({
      type: `ROLE_${action.toUpperCase()}`,
      title: 'Role Management Update',
      message: `Role "${role.name}" was ${action} by ${actor?.email || 'System'} (${actor?.role || 'Unknown Role'}).`,
      targetRoles,
    });
  }

  @OnEvent('permission.*')
  async handlePermissionEvent(payload: any) {
    const { action, permission, actor } = payload;
    const targetRoles = ['SUPER_ADMIN'];

    await this.notificationsService.createNotification({
      type: `PERMISSION_${action.toUpperCase()}`,
      title: 'Permission Update',
      message: `Permission "${permission.action}" was ${action} by ${actor?.email || 'System'} (${actor?.role || 'Unknown Role'}).`,
      targetRoles,
    });
  }
}
