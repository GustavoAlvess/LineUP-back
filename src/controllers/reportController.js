import * as reportService from '../lib/services/reportService.js';
import controllerHandler from '../lib/controllerHandler.js';

const obter = controllerHandler('Não foi possível gerar o relatório do evento.', async (req, res) => {
  res.json(await reportService.obter(req.params.eventoId, req.user.id));
});

export { obter };