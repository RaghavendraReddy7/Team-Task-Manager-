const { validationResult } = require('express-validator');

/**
 * Validation middleware - checks for express-validator errors
 * Returns 400 with array of error messages if validation fails
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return res.status(400).json({ errors: messages });
  }
  next();
};

module.exports = validate;
