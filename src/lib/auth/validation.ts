export const staffActions = ['CALL','RECALL','RECEIVE','HOLD','NO_SHOW','REQUEUE','APPROVE_PRIORITY','REMOVE_PRIORITY'] as const;
export type StaffAction = typeof staffActions[number];
export type ActionState = { error?: string; success?: string };
export function parseStaffAction(form: FormData) {
  const id = form.get('ticket_id');
  const rawVersion = form.get('row_version');
  const action = form.get('action');
  const rawNote = form.get('note');
  const note = typeof rawNote === 'string' ? rawNote.trim() : '';
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  if (typeof rawVersion !== 'string' || !/^[1-9]\d*$/.test(rawVersion)) return null;
  const version = Number(rawVersion);
  if (!Number.isSafeInteger(version) || typeof action !== 'string' || !staffActions.includes(action as StaffAction) || note.length > 1000) return null;
  if ((action === 'HOLD' || action === 'APPROVE_PRIORITY') && !note) return null;
  return { id, version, action: action as StaffAction, note: note || null };
}
