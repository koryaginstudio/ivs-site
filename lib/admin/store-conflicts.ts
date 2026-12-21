// Rebase only when the keys touched by a transaction have not changed.
export type Content = Record<string, unknown>;
export type Change = { key: string; value: unknown; remove?: boolean };
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function rebaseChanges(base: Content, current: Content, changes: Change[]): Content {
  const next = { ...current };
  for (const { key, value, remove } of changes) {
    if (!equal(base[key], current[key])) {
      throw new Error("Этот раздел уже изменён другим пользователем. Обновите страницу и повторите действие.");
    }
    if (remove) delete next[key];
    else next[key] = value;
  }
  return next;
}
