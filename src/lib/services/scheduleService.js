import { query } from '../db.js';
import * as eventService from './eventService.js';
import { httpError } from '../errors.js';

const COLUNAS_ITEM = `
  id,
  evento_id AS "eventoId",
  titulo,
  palestrante_ou_atracao AS "palestranteOuAtracao",
  palco_ou_sala AS "palcoOuSala",
  horario_inicio AS "horarioInicio",
  horario_fim AS "horarioFim",
  capacidade
`;

async function listar(eventoId) {
  await eventService.obterPublico(eventoId);
  const resultado = await query(
    `SELECT ${COLUNAS_ITEM}
     FROM itens_programacao
     WHERE evento_id = $1
     ORDER BY horario_inicio ASC`,
    [eventoId],
  );
  return resultado.rows;
}

async function criar(eventoId, organizadorId, dados = {}) {
  await eventService.buscarEventoDoOrganizador(eventoId, organizadorId);
  const { titulo, palcoOuSala } = dados;
  if (typeof titulo !== 'string' || !titulo.trim() ||
      typeof palcoOuSala !== 'string' || !palcoOuSala.trim()) {
    throw httpError(400, 'Título e palco ou sala são obrigatórios.');
  }
  if (titulo.trim().length > 255 || palcoOuSala.trim().length > 150) {
    throw httpError(400, 'Título ou palco/sala excede o limite permitido.');
  }
  if (dados.palestranteOuAtracao !== undefined &&
      dados.palestranteOuAtracao !== null &&
      (typeof dados.palestranteOuAtracao !== 'string' ||
       dados.palestranteOuAtracao.length > 255)) {
    throw httpError(400, 'Palestrante ou atração inválido.');
  }

  const horarioInicio = new Date(dados.horarioInicio);
  const horarioFim = new Date(dados.horarioFim);
  if (Number.isNaN(horarioInicio.getTime()) || Number.isNaN(horarioFim.getTime()) ||
      horarioFim <= horarioInicio) {
    throw httpError(400, 'Os horários da programação são inválidos.');
  }
  const capacidade = dados.capacidade === undefined || dados.capacidade === null
    ? null
    : Number(dados.capacidade);
  if (capacidade !== null &&
      (!Number.isInteger(capacidade) || capacidade < 1 || capacidade > 2147483647)) {
    throw httpError(400, 'Capacidade inválida.');
  }

  const resultado = await query(
    `INSERT INTO itens_programacao
      (evento_id, titulo, palestrante_ou_atracao, palco_ou_sala, horario_inicio, horario_fim, capacidade)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COLUNAS_ITEM}`,
    [
      eventoId,
      titulo.trim(),
      dados.palestranteOuAtracao || null,
      palcoOuSala.trim(),
      horarioInicio,
      horarioFim,
      capacidade,
    ],
  );
  return resultado.rows[0];
}

async function favoritar(itemProgramacaoId, usuarioId) {
  const resultado = await query(
    `INSERT INTO agenda_favoritos (usuario_id, item_programacao_id)
     SELECT $1, id FROM itens_programacao WHERE id = $2
     ON CONFLICT (usuario_id, item_programacao_id)
     DO UPDATE SET item_programacao_id = EXCLUDED.item_programacao_id
     RETURNING usuario_id AS "usuarioId", item_programacao_id AS "itemProgramacaoId"`,
    [usuarioId, itemProgramacaoId],
  );
  if (!resultado.rows[0]) throw httpError(404, 'Item de programação não encontrado.');
  return resultado.rows[0];
}

async function desfavoritar(itemProgramacaoId, usuarioId) {
  await query(
    'DELETE FROM agenda_favoritos WHERE usuario_id = $1 AND item_programacao_id = $2',
    [usuarioId, itemProgramacaoId],
  );
}

export { listar, criar, favoritar, desfavoritar };
