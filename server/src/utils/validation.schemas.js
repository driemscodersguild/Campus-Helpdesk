// Zod schemas for every request body (docs/10 §5.1 step 1, bodies per docs/06).
const { z } = require('zod');

// docs/08 §4: strip HTML tags/script markup from free text BEFORE length
// checks, so a payload made only of markup fails validation instead of
// being stored empty. `<` not followed by a letter (e.g. "temp < 30C")
// is left alone. Applied to title, description, comment and reason.
const stripHtml = (s) => s.replace(/<\/?[A-Za-z][^>]*>/g, '').replace(/\s+/g, ' ').trim();
const text = (min, minMsg, max) =>
  z.string().transform(stripHtml).pipe(z.string().min(min, minMsg).max(max));

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

// POST /tickets arrives as multipart/form-data, so IDs arrive as strings → coerce.
const ticketCreateSchema = z.object({
  title: text(5, 'Title must be at least 5 characters', 150),
  description: text(10, 'Description must be at least 10 characters', 2000),
  room: z.string().trim().min(2, 'Room must be at least 2 characters').max(50),
  categoryId: z.coerce.number().int().positive('categoryId must be a positive integer')
});

const commentSchema = z.object({
  comment: text(2, 'Comment must be at least 2 characters', 2000)
});

const reopenSchema = z.object({
  reason: text(10, 'Reason must be at least 10 characters', 500)
});

// Staff may only move tickets through claim/progress/resolve (docs/06 §5.2).
const statusUpdateSchema = z.object({
  status: z.enum(['ASSIGNED', 'IN_PROGRESS', 'RESOLVED']),
  comment: text(3, 'Note must be at least 3 characters', 1000).optional()
});

// Shared by /tickets/:id, /notifications/:id/read, etc.
const idParamSchema = z.object({
  id: z.coerce.number().int().positive('id must be a positive integer')
});

// GET /tickets query params (docs/06 §4.2).
const ticketListQuerySchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

// GET /staff/tickets query params (docs/06 §5.1). assignedToMe stays a string
// ('true'/'false') because z.coerce.boolean('false') === true.
const staffQueueQuerySchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  assignedToMe: z.enum(['true', 'false']).optional(),
  departmentId: z.coerce.number().int().positive().optional()
});

// GET /notifications query params (docs/06 §7.1). unreadOnly stays a string
// ('true'/'false') because z.coerce.boolean('false') === true.
const notificationListQuerySchema = z.object({
  unreadOnly: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

// GET /admin/tickets query params (docs/06 §6.1).
const adminQuerySchema = z.object({
  departmentId: z.coerce.number().int().positive().optional(),
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED']).optional(),
  isOverdue: z.enum(['true', 'false']).optional()
});

// GET /admin/reports/monthly query params (docs/06 §6.2): year, month.
// Defaults to the current period so the dashboard works without params.
const reportQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(() => new Date().getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(() => new Date().getMonth() + 1)
});

module.exports = {
  loginSchema,
  ticketCreateSchema,
  commentSchema,
  reopenSchema,
  statusUpdateSchema,
  idParamSchema,
  ticketListQuerySchema,
  staffQueueQuerySchema,
  notificationListQuerySchema,
  adminQuerySchema,
  reportQuerySchema
};
