const STATUS_POR_CODIGO_PRISMA = {
  P2000: 400,
  P2002: 409,
  P2003: 409,
  P2023: 400,
  P2025: 404,
};

function controllerHandler(mensagemErro, executar) {
  return async (req, res, next) => {
    try {
      return await executar(req, res);
    } catch (error) {
      if (res.headersSent) return next(error);

      const status = error?.status || STATUS_POR_CODIGO_PRISMA[error?.code] || 500;
      if (status >= 500) console.error(error);
      return res.status(status).json({
        erro: error?.status && error.status < 500 ? error.message : mensagemErro,
      });
    }
  };
}

export default controllerHandler;
