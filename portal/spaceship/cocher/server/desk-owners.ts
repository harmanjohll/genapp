/**
 * The emails that own the app: the DESK_OWNERS setting if it has any, otherwise
 * the file next to this one, which only the server reads. A published prototype
 * cannot be given settings, so the file is what it has.
 */
export const ownersOf = (setting: string, fromFile: string): string[] =>
  (setting.trim() ? setting : fromFile)
    .split(/[,\n]/)
    .map((e) => e.trim())
    .filter(Boolean)
