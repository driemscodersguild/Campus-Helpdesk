// Zod validation gate: 400 with the standard envelope on bad input.
// validate(loginSchema) → body, validate(idParamSchema, 'params') → route params.
const { failure } = require('../utils/response.util');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`);
      return failure(res, 400, 'VALIDATION_ERROR', 'Request validation failed', details);
    }
    req[source] = result.data; // keeps coerced values (e.g. categoryId "7" → 7)
    return next();
  };
}

module.exports = validate;
