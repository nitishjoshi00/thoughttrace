// A real PostgreSQL inside Node that looks like the pool of the `pg` package, with a plug that can be pulled.
const { PGlite } = require('@electric-sql/pglite');

const gone = () => Promise.reject(Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }));

function database() {
  const pg = new PGlite();
  const query = async (sql, values) => {
    if (db.away) return gone();
    db.asked.push(sql);
    return values ? pg.query(sql, values) : (await pg.exec(sql)).at(-1); // without values there may be several statements, as in `pg`
  };
  const db = { away: false, asked: [], pg, query, connect: async () => (db.away ? gone() : { query, release() {} }), end: () => pg.close() };
  return db;
}

module.exports = { database };
