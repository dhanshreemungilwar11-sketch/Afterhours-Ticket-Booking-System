/** True once an event's start time has been reached. One definition, used by every rule. */
export function hasStarted(startsAt: string | Date, now: Date = new Date()): boolean {
  return new Date(startsAt).getTime() <= now.getTime();
}
