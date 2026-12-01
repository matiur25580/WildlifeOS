export const permissions = {
  "protectedAreas:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "protectedAreas:create": ["owner", "admin", "conservation_manager"],
  "protectedAreas:update": ["owner", "admin", "conservation_manager"],
  "protectedAreas:archive": ["owner", "admin"],
  "species:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "species:create": ["owner", "admin", "conservation_manager", "researcher"],
  "habitats:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "habitats:create": ["owner", "admin", "conservation_manager", "researcher"],
  "observations:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "observations:create": ["owner", "admin", "conservation_manager", "field_officer", "researcher"],
  "patrols:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "patrols:create": ["owner", "admin", "conservation_manager", "field_officer"],
  "patrols:update": ["owner", "admin", "conservation_manager", "field_officer"],
  "incidents:read": ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"],
  "incidents:create": ["owner", "admin", "conservation_manager", "field_officer", "researcher"],
  "incidents:update": ["owner", "admin", "conservation_manager", "field_officer"],
  "conservation:analytics": ["owner", "admin", "conservation_manager", "researcher", "viewer"]
} as const;
export type Permission = keyof typeof permissions;
export function hasPermission(role: string, permission: Permission): boolean {
  return (permissions[permission] as readonly string[]).includes(role);
}
