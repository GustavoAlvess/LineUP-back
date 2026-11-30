import { statusHttpDoErro } from './errors.js';

function responderErroController(error, res, next, mensagemErro) {
  if (res.headersSent) return next(error);

  const status = statusHttpDoErro(error);
  if (status >= 500) console.error(mensagemErro, error);
  return res.status(status).json({
    erro: error?.status && error.status < 500 ? error.message : mensagemErro,
  });
}

export default responderErroController;
