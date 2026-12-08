import { AppError } from './errorHandler.js';

/**
 * Validates req.body, req.query, and/or req.params against Zod schemas.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.params) {
        const parsed = schemas.params.safeParse(req.params);
        if (!parsed.success) {
          return next(
            new AppError(
              parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
              400,
              'VALIDATION_ERROR'
            )
          );
        }
        req.validatedParams = parsed.data;
      }

      if (schemas.query) {
        const parsed = schemas.query.safeParse(req.query);
        if (!parsed.success) {
          return next(
            new AppError(
              parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
              400,
              'VALIDATION_ERROR'
            )
          );
        }
        req.validatedQuery = parsed.data;
      }

      if (schemas.body) {
        const parsed = schemas.body.safeParse(req.body);
        if (!parsed.success) {
          return next(
            new AppError(
              parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
              400,
              'VALIDATION_ERROR'
            )
          );
        }
        req.body = parsed.data;
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
