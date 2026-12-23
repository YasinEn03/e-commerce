import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

/** The endpoint can be used without login. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** The endpoint can only be used with at least one of these roles. */
export const Roles = (...roles: string[]) =>
  applyDecorators(SetMetadata(ROLES, roles), ApiBearerAuth());
