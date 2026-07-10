const { ZodError } = require('zod');

const validate = (schema, source = 'body') => async (req, res, next) => {
  try {
    const payload = req[source] || {};
    const parsed = schema.parse(payload);
    req[source] = parsed;
    next();
  } catch (error) {
    console.log("err", error);
    if (error instanceof ZodError) {
      const errors = error.errors.map((err) => ({ path: err.path.join('.'), message: err.message }));
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    return res.status(500).json({ success: false, message: 'Validation middleware error' });
  }
};

module.exports = { validate };
