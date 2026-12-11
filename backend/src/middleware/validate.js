export function validate(schema) {
  return function validateRequest(request, _response, next) {
    const result = schema.safeParse({
      body: request.body ?? {},
      params: request.params,
      query: request.query,
    });

    if (!result.success) {
      return next({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    request.validated = result.data;
    return next();
  };
}
