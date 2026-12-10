// Central application constants — no secrets live here (see .env).
require('dotenv').config();

const ROLES = Object.freeze(['student', 'staff', 'hod']);

const TICKET_STATUS = Object.freeze([
  'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'
]);

const PRIORITY_LEVELS = Object.freeze(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const NOTIFICATION_TYPES = Object.freeze(['INFO', 'STATUS_CHANGE', 'ESCALATION']);

const SLA_HOURS = 48;
const DAILY_TICKET_LIMIT = 5;
const API_PREFIX = '/api/v1';

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ROLES,
  TICKET_STATUS,
  PRIORITY_LEVELS,
  NOTIFICATION_TYPES,
  SLA_HOURS,
  DAILY_TICKET_LIMIT,
  API_PREFIX
};
