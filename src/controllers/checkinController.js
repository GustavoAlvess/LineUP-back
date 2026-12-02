import * as checkinService from '../lib/services/checkinService.js';
import responderErroController from '../lib/controllerError.js';

function publicarResultado(req, res, dados, mensagem) {
  const ponto = req.body.nome_ponto_acesso.trim();
  req.app.locals.publicarCheckin?.(req.user.id, ponto, {
    ...dados,
    liberado: dados.resultado === 'SUCESSO',
    mensagem,
  });
  res.set('X-LineUP-Leitura-Processada', '1');
}

const validar = async (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      Object.keys(req.body).length === 0) {
    return res.status(400).json({ erro: 'O corpo da requisição não pode estar vazio.' });
  }

  try {
    const resultado = await checkinService.validar(req.body, req.user);
    publicarResultado(req, res, resultado, 'Check-in registrado.');
    return res.json({ resultado: resultado.resultado, eventoId: resultado.eventoId });
  } catch (error) {
    if (error.checkin) publicarResultado(req, res, error.checkin, error.message);
    return responderErroController(error, res, next, 'Não foi possível validar o ingresso.');
  }
};

export { validar };
