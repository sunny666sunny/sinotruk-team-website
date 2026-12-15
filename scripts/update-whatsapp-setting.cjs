const { createClient } = require('@libsql/client')
const url = process.env.DATABASE_URL || 'file:admin.db'
const c = createClient({ url })
;(async () => {
  const r = await c.execute({ sql: "UPDATE Setting SET value='https://wa.me/8617610960362' WHERE key='social_whatsapp'", args: [] })
  console.log('rowsAffected', r.rowsAffected)
  const s = await c.execute({ sql: "SELECT value FROM Setting WHERE key='social_whatsapp'", args: [] })
  console.log(JSON.stringify(s.rows))
})().catch((e) => { console.error(e); process.exit(1) })
