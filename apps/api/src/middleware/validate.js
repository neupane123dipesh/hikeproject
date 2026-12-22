import { HttpError } from '../utils/HttpError.js';

export function validate({ body, query, params } = {}) {
  return function validator(req, res, next) {
    try {
      if (body) {
        req.validatedBody = body.parse(req.body ?? {});
      }
      if (query) {
        req.validatedQuery = query.parse(req.query ?? {});
      }
      if (params) {
        req.validatedParams = params.parse(req.params ?? {});
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function validated(req, source = 'body') {
  if (source === 'query') return req.validatedQuery ?? req.query ?? {};
  if (source === 'params') return req.validatedParams ?? req.params ?? {};
  return req.validatedBody ?? req.body ?? {};
}

export function assert(condition, status, message) {
  if (!condition) throw new HttpError(status, message);
}
