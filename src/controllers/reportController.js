import * as reportService from '../lib/services/reportService.js';
import responderErroController from '../lib/controllerError.js';

const obter = async (req, res, next) => {
  try {
    const relatorio = await reportService.obter(req.params.eventoId, req.user.id);
    return res.json(relatorio);
  } catch (error) {
    return responderErroController(error, res, next, 'Não foi possível gerar o relatório do evento.');
  }
};

export { obter };