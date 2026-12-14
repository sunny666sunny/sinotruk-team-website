export const MIGRATION_TABLES = [
  'Admin',
  'Category',
  'Subcategory',
  'Product',
  'PerformanceItem',
  'News',
  'PageContent',
  'SeoMeta',
  'SeoSubmission',
  'Inquiry',
  'Setting',
  'Media',
  'Part',
  'NewsSource',
  'NewsRevision',
  'ContentJob',
]

export const PRISMA_MODEL_BY_TABLE = {
  Admin: 'admin',
  Category: 'category',
  Subcategory: 'subcategory',
  Product: 'product',
  PerformanceItem: 'performanceItem',
  News: 'news',
  PageContent: 'pageContent',
  SeoMeta: 'seoMeta',
  SeoSubmission: 'seoSubmission',
  Inquiry: 'inquiry',
  Setting: 'setting',
  Media: 'media',
  Part: 'part',
  NewsSource: 'newsSource',
  NewsRevision: 'newsRevision',
  ContentJob: 'contentJob',
}

const BOOLEAN_FIELDS = {
  Product: ['isActive'],
  News: ['isPublished'],
  Inquiry: ['consent', 'isRead'],
  Part: ['isActive'],
  NewsSource: ['enabled', 'allowImages'],
}

const DATE_FIELDS = {
  Admin: ['createdAt'],
  Category: ['createdAt', 'updatedAt'],
  Product: ['createdAt', 'updatedAt'],
  News: ['createdAt', 'updatedAt'],
  PageContent: ['updatedAt'],
  SeoMeta: ['updatedAt'],
  SeoSubmission: ['createdAt'],
  Inquiry: ['createdAt'],
  Setting: ['updatedAt'],
  Media: ['createdAt'],
  Part: ['createdAt', 'updatedAt'],
  NewsSource: ['lastPolledAt', 'createdAt', 'updatedAt'],
  NewsRevision: ['createdAt'],
  ContentJob: ['createdAt', 'updatedAt', 'publishedAt'],
}

export function normalizeSqliteRow(table, row) {
  const normalized = { ...row }

  for (const field of BOOLEAN_FIELDS[table] || []) {
    if (normalized[field] !== null && normalized[field] !== undefined) {
      normalized[field] = Boolean(normalized[field])
    }
  }

  for (const field of DATE_FIELDS[table] || []) {
    if (normalized[field] !== null && normalized[field] !== undefined) {
      normalized[field] = new Date(normalized[field])
    }
  }

  for (const [field, value] of Object.entries(normalized)) {
    if (typeof value === 'bigint') normalized[field] = Number(value)
  }

  return normalized
}
