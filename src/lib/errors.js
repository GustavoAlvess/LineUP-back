const STATUS_POR_CODIGO_POSTGRES = {
  '22P02': 400,
  '22001': 400,
  '23502': 400,
  '23503': 409,
  '23505': 409,
  '23514': 400,
};

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function statusHttpDoErro(error) {
  return error?.status || STATUS_POR_CODIGO_POSTGRES[error?.code] || 500;
}
