const { HttpError } = require('./http');

// There is no login, so a new notebook costs nothing, and the free database has room for 500 MB. Counting requests is not enough:
// 600 small ones are a busy afternoon, 600 big ones are a third of the database. So this counts what is written.
function budget({ bytes, ms, key }) {
  let used = new Map();
  let until = 0;
  return (req, res, next) => {
    if (!req.size) return next();
    if (Date.now() > until) {
      used = new Map();
      until = Date.now() + ms;
    }
    const who = key(req);
    const sum = (used.get(who) || 0) + req.size;
    used.set(who, sum);
    // 429 means "later" to the page: the change stays in its outbox and nothing is lost
    if (sum > bytes) throw new HttpError(429, 'That is a lot of writing for one day. It is kept in your browser and goes out later');
    next();
  };
}

module.exports = { budget };
