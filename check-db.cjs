const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');

const adapter = new PrismaLibSql({ url: 'file:admin.db' });
const prisma = new PrismaClient({ adapter });

const models = [
  'admin', 'category', 'subcategory', 'product', 'news',
  'newsCategory', 'page', 'seoMeta', 'setting', 'inquiry', 'part',
];

(async () => {
  for (const m of models) {
    try {
      console.log(String(m).padEnd(14), await prisma[m].count());
    } catch (e) {
      console.log(String(m).padEnd(14), 'ERR ' + String(e.message).split('\n')[0]);
    }
  }
  await prisma.$disconnect();
})();
