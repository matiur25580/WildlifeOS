export const permissions = {
  "protectedAreas:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "protectedAreas:create": ["owner", "admin", "conservation_manager"],
  "protectedAreas:update": ["owner", "admin", "conservation_manager"],
  "protectedAreas:archive": ["owner", "admin"]
} as const;

export type Permission = keyof typeof permissions;
export function hasPermission(role: string, permission: Permission): boolean {
  return (permissions[permission] as readonly string[]).includes(role);
}
