// The small things that every route needs.
const { isDown } = require('./db');

class HttpError extends Error {
  constructor(status, message, code, more) {
    super(message);
    this.status = status;
    this.code = code;
    this.more = more; // goes into the answer as well
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// There is no login. The browser makes one random id and sends it along, and everybody only sees rows with their own id.
function visitor(req, res, next) {
  const id = req.get('x-visitor');
  if (!UUID.test(id || '')) throw new HttpError(400, 'The x-visitor header has to be a UUID', 'NO_VISITOR');
  req.visitor = id.toLowerCase();
  next();
}

function uuidParam(req, res, next, value) {
  if (!UUID.test(value)) throw new HttpError(404, 'Not found');
  next();
}

function uuid(value) {
  if (!UUID.test(value || '')) throw new HttpError(400, 'The id has to be a UUID');
  return value;
}

// Returns the trimmed text, or stops the request with a sentence that the page can show.
function text(value, name, max) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean) throw new HttpError(400, `${name} is missing`);
  if (clean.length > max) throw new HttpError(400, `${name} can have ${max} characters at most`);
  return clean;
}

// Like text(), but empty is allowed and means that somebody cleared the field.
function maybeText(value, name, max) {
  return typeof value === 'string' && !value.trim() ? null : text(value, name, max);
}

const KINDS = ['idea', 'question', 'dead end', 'aha'];
function kind(value = 'idea') {
  if (!KINDS.includes(value)) throw new HttpError(400, `A thought is one of these: ${KINDS.join(', ')}`);
  return value;
}

// The moment of a thought comes from the browser, because it may have waited there for the server. The future is not a moment.
function moment(value) {
  const date = new Date(value ?? Date.now());
  if (Number.isNaN(date.getTime())) throw new HttpError(400, 'That is not a date');
  return date > new Date() ? new Date() : date;
}

const TYPES = ['learn', 'code', 'bug', 'design', 'decision', 'review'];
function type(value = 'code') {
  if (!TYPES.includes(value)) throw new HttpError(400, `A page is one of these: ${TYPES.join(', ')}`);
  return value;
}

function difficulty(value) {
  if (!['Easy', 'Medium', 'Hard'].includes(value)) throw new HttpError(400, 'Difficulty has to be Easy, Medium or Hard');
  return value;
}

// The last stop for every error. The details go to the log, the visitor gets one clear sentence.
function onError(error, req, res, next) {
  // Express knows it by its four parameters
  if (res.headersSent) return next(error);
  if (error.status && error.status < 500) return res.status(error.status).json({ error: error.message, code: error.code });
  console.error(req.method, req.path, error.message);
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, code: error.code, ...error.more });
  if (isDown(error)) return res.status(503).json({ error: "The database doesn't answer", code: 'DATABASE_DOWN' });
  res.status(500).json({ error: 'Something went wrong on the server' });
}

module.exports = { HttpError, visitor, uuid, uuidParam, text, maybeText, kind, type, moment, difficulty, onError };
