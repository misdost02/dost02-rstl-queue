export type StaffRole = 'RECEPTIONIST' | 'ADMIN';
export type StaffMembership = { user_id: string; active: boolean; role: string };
export function authorizedStaff(
  user: { id: string; is_anonymous?: boolean } | null,
  membership: StaffMembership | null,
): membership is StaffMembership & { role: StaffRole } {
  return !!user && user.is_anonymous === false && !!membership &&
    membership.user_id === user.id && membership.active === true &&
    (membership.role === 'RECEPTIONIST' || membership.role === 'ADMIN');
}
