export const queueSections = [
  { status: 'CALLED', label: 'At the Counter' },
  { status: 'WAITING', label: 'Waiting' },
  { status: 'HOLD', label: 'On hold' },
  { status: 'NO_SHOW', label: 'No-show' },
] as const;
export function elapsedDuration(start: string, end: number) {
  const seconds=Math.max(0,Math.floor((end-new Date(start).getTime())/1000));
  if(!Number.isFinite(seconds))return 'Unavailable';
  return `${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m ${seconds%60}s`;
}
export function pageNumber(value: string|undefined) {
  const number=Number(value??'1');return Number.isSafeInteger(number)&&number>0&&number<=10000?number:1;
}
