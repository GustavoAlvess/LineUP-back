import { statusHttpDoErro } from './errors.js';

function controllerHandler(mensagemErro, executar) {
  return async (req, res, next) => {
    try {
      return await executar(req, res);
    } catch (error) {
      if (res.headersSent) return next(error);

      const status = statusHttpDoErro(error);
      if (status >= 500) console.error(error);
      return res.status(status).json({
        erro: error?.status && error.status < 500 ? error.message : mensagemErro,
      });
    }
  };
}

export default controllerHandler;
