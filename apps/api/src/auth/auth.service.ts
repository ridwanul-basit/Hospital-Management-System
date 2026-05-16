import { Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import Redis from 'ioredis';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    @Inject('REDIS_CLIENT') private redis: Redis,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: { include: { permissions: true } } },
    });

    if (user && (user.password === pass || await bcrypt.compare(pass, user.password))) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const permissions = user.role.permissions.map((p: any) => p.action);
    
    // Only use Redis for frontend/performance state during login
    await this.cachePermissionsInRedis(user.id, permissions);

    const payload = { 
      email: user.email, 
      sub: user.id, 
      role: user.role.name 
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        permissions 
      }
    };
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    // Direct Database check for backend security (No Redis dependency)
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: { include: { permissions: true } } },
    });
    
    return user?.role?.permissions.map((p: any) => p.action) || [];
  }

  // New method specifically for Redis caching (if needed for frontend)
  async cachePermissionsInRedis(userId: string, permissions: string[]) {
    try {
      await this.redis.set(`user_perms:${userId}`, JSON.stringify(permissions), 'EX', 86400);
    } catch (e) {
      console.warn('Redis Cache failed:', e.message);
    }
  }
}
