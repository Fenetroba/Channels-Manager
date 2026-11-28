import type { Request, Response, NextFunction } from 'express';
import type { ZodTypeAny, z } from 'zod';

type ValidateTarget = 'body' | 'query' | 'params';

/**
 * Zod validation middleware. Validates req[target] against schema and replaces
 * it with the parsed (coerced + defaulted) value. Throws on failure so the
 * central error handler returns a consistent 400.
 */
export function validate<T extends ZodTypeAny>(
  schema: T,
  target: ValidateTarget = 'body',
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(result.error);
      return;
    }
    // Replace with the parsed/defaulted value so controllers receive clean data
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- intentional cast for req mutation
    (req as any)[target] = result.data as z.infer<T>;
    next();
  };
}
