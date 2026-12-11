/*
  Every successful response has the same shape:
    { success: true, message, data, meta? }
  `data` is the resource itself (an event, a booking, a list...).
*/
function sendSuccess(res, { status = 200, message = 'OK', data = null, meta } = {}) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

module.exports = { sendSuccess };
