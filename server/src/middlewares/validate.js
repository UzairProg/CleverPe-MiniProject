import { ApiError } from '../utils/ApiError.js';

/**
 * Validate req.body, req.query, and/or req.params against a Zod schema map.
 * Returns 400 VALIDATION_ERROR with field-level details on failure.
 *
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const fieldErrors = {};

    for (const target of ['params', 'query', 'body']) {
      const schema = schemas[target];
      if (!schema) continue;

      const result = schema.safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.length > 0 ? `${target}.${issue.path.join('.')}` : target;
          fieldErrors[path] = issue.message;
        }
      } else {
        req[target] = result.data;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', fieldErrors));
    }

    return next();
  };
}
