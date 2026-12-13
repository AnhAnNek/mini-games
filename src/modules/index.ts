export const MODULE_CATALOG = [
  'auth',
  'users',
  'games',
  'rooms',
  'matchmaking',
  'engines',
  'rankings',
  'history',
  'analysis',
  'spectators',
  'notifications',
  'settings',
  'admin',
  'health',
  'home',
] as const;

export type ModuleName = (typeof MODULE_CATALOG)[number];
