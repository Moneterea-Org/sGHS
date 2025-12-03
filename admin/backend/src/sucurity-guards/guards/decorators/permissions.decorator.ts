import { SetMetadata } from '@nestjs/common';

/**
 * The key used to store required permissions metadata.
 */
export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to specify the permissions required to access a route or controller.
 * @param permissions A list of permission strings (e.g., 'staff.read_all', 'audit_log.read_detail').
 */
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
