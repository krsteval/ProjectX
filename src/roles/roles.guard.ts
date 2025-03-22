import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from './roles.enum';

export interface RequestWithUser extends Request {
  user: {
    role: {
      id: RoleEnum;
    };
    id: string;
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<number[]>('roles', [
      context.getClass(),
      context.getHandler(),
    ]);
    if (!roles.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    return (
      request.user?.role?.id !== undefined &&
      roles.includes(request.user.role.id)
    );
  }
}
