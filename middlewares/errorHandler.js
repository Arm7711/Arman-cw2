export default function globalErrorMiddleware(error, req, res, next) {
  const handlers = [
    {
      match: (err) => err.code === 'LIMIT_FILE_SIZE',
      handle: () =>
        res.status(400).json({
          success: false,
          error: 'File too large',
          message: 'Max allowed size: 2 MB for profiles, 5 MB for restaurants and products'
        })
    },
    {
      match: (err) => err.code === 'LIMIT_UNEXPECTED_FILE',
      handle: () =>
        res.status(400).json({
          success: false,
          error: 'Unexpected file field',
          message: 'Check the field name used in your request'
        })
    },
    {
      match: (err) => err.message === 'Only image files are allowed',
      handle: (err) =>
        res.status(400).json({
          success: false,
          error: err.message
        })
    },
    {
      match: (err) => err.name === 'SequelizeValidationError',
      handle: (err) => {
        const validationIssues = err.errors.map(issue => ({
          field: issue.path,
          message: issue.message
        }));

        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          details: validationIssues
        });
      }
    },
    {
      match: (err) => err.name === 'SequelizeUniqueConstraintError',
      handle: () =>
        res.status(409).json({
          success: false,
          error: 'Duplicate entry'
        })
    },
    {
      match: (err) => err.name === 'SequelizeDatabaseError',
      handle: (err) =>
        res.status(500).json({
          success: false,
          error: 'Database error',
          message: err.message
        })
    }
  ];

  for (const rule of handlers) {
    if (rule.match(error)) {
      return rule.handle(error);
    }
  }

  return next(error);
}