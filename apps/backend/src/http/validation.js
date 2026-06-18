function validationError(result) {
  const error = new Error('Invalid request payload');
  error.statusCode = 400;
  error.code = 'VALIDATION_ERROR';
  error.details = {
    fieldErrors: result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
      code: issue.code,
    })),
  };
  return error;
}

function parseWithSchema(schema, value) {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw validationError(result);
  }

  return result.data;
}

module.exports = {
  validationError,
  parseWithSchema,
};
