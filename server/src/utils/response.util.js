// Standard success envelope (docs/03 §2.6)
function success(res, data, message = 'OK', status = 200) {
  return res.status(status).json({ success: true, data, message });
}

// Standard error envelope
function failure(res, status, code, message, details = []) {
  return res.status(status).json({
    success: false,
    error: { code, message, details }
  });
}

module.exports = { success, failure };
