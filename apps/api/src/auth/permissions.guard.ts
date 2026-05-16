import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './permissions.decorator';
import { AuthService } from './auth.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private authService: AuthService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) return false;
    
    // Super Admin has all permissions
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Fetch real permissions from Redis (managed via AuthService)
    const permissions = await this.authService.getUserPermissions(user.userId);
    
    return requiredPermissions.some((permission) => permissions.includes(permission));
  }
}
