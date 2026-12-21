// Streaming CSV helper (docs/10 Step 4 task 2): escape one cell and emit one
// row at a time — callers write chunks straight to the response, so the full
// CSV string is never built in memory.

const escapeCell = (value) => {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// values -> "a,b,\"c,d\"\r\n" (CRLF per RFC 4180)
const csvRow = (values) => `${values.map(escapeCell).join(',')}\r\n`;

module.exports = { csvRow };
