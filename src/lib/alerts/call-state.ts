import type { ClientTicket } from '@/lib/intake/types';
export function callKey(ticket: ClientTicket) {
  return ticket.status === 'CALLED' ? `${ticket.id}:${ticket.called_at ?? ''}:${ticket.row_version}` : null;
}
export function acceptTicketSnapshot(current: ClientTicket, next: ClientTicket) {
  return current.id === next.id && Number.isSafeInteger(next.row_version) && next.row_version >= current.row_version;
}
