/** True once an event's start time has been reached. One definition, used by every rule. */
function hasStarted(startsAt, now = new Date()) {
  return new Date(startsAt).getTime() <= now.getTime();
}

module.exports = { hasStarted };
