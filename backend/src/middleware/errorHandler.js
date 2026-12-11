export function notFoundHandler(_request, _response, next) {
  next({ status: 404, code: "NOT_FOUND", message: "The requested resource was not found." });
}

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  const isDuplicate = error.code === 11000;
  const isInvalidId = error.name === "CastError";
  const isValidation = error.name === "ValidationError";
  const isDatabaseUnavailable = error.name === "MongooseServerSelectionError"
    || error.name === "MongoServerSelectionError";
  const status = error.status
    ?? (isDuplicate ? 409 : isInvalidId || isValidation ? 400 : isDatabaseUnavailable ? 503 : 500);
  const code = isDuplicate
    ? "DUPLICATE_RESOURCE"
    : isInvalidId
      ? "INVALID_ID"
      : isValidation
        ? "VALIDATION_ERROR"
        : isDatabaseUnavailable
          ? "DATABASE_UNAVAILABLE"
          : (error.code ?? "INTERNAL_ERROR");
  const message = isDuplicate
    ? "A record with that value already exists."
    : isInvalidId
      ? "The supplied identifier is invalid."
      : isValidation
        ? "The submitted data is invalid."
        : isDatabaseUnavailable
          ? "The database is temporarily unavailable."
          : (error.message ?? "An unexpected error occurred.");

  if (status >= 500) console.error(error);

  response.status(status).json({
    error: {
      code,
      message,
      ...(error.details ? { details: error.details } : {}),
      ...(isValidation
        ? { fields: Object.values(error.errors).map(({ path, message: fieldMessage }) => ({ field: path, message: fieldMessage })) }
        : {}),
    },
  });
}
