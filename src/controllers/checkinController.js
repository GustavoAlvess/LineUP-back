import * as checkinService from '../lib/services/checkinService.js';
import controllerHandler from '../lib/controllerHandler.js';

const validar = controllerHandler('Não foi possível validar o ingresso.', async (req, res) => {
  res.json(await checkinService.validar(req.body, req.user));
});

export { validar };