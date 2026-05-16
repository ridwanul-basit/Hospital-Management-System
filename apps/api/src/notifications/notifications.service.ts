import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  private logger = new Logger('NotificationsService');

  constructor(
    private prisma: PrismaService,
    private gateway: NotificationsGateway,
  ) {}

  async createNotification(data: {
    type: string;
    title: string;
    message: string;
    targetRoles?: string[];
    targetUserIds?: string[];
  }) {
    try {
      let recipientIds: string[] = data.targetUserIds || [];

      if (data.targetRoles && data.targetRoles.length > 0) {
        const users = await this.prisma.user.findMany({
          where: {
            role: {
              name: { in: data.targetRoles },
            },
            deletedAt: null,
          },
          select: { id: true },
        });
        recipientIds = [...new Set([...recipientIds, ...users.map(u => u.id)])];
      }

      if (recipientIds.length === 0) return [];

      // 2. Save notifications to DB
      const notifications = await Promise.all(
        recipientIds.map(userId =>
          this.prisma.notification.create({
            data: {
              userId,
              type: data.type,
              title: data.title,
              message: data.message,
            },
          })
        )
      );

      // 3. Emit via WebSockets
      notifications.forEach(notif => {
        this.gateway.sendToRoom(`user_${notif.userId}`, 'notification', notif);
      });

      return notifications;
    } catch (err) {
      this.logger.error('Failed to create notification', err.stack);
      return [];
    }
  }

  async getMyNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }
}
