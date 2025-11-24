export function formatPermissionName(permissionName: string): string {
  return permissionName
    ?.replace(/[._]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase()) || 'Unknown Permission';
}