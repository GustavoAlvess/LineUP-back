import { query, withTransaction } from '../db.js';
import { gerarTokenNfc } from '../nfcCrypto.js';
import { httpError } from '../errors.js';
import * as eventService from './eventService.js';

const COLUNAS_LOTE = `
  id,
  evento_id AS "eventoId",
  nome,
  preco,
  quantidade_total AS "quantidadeTotal",
  quantidade_vendida AS "quantidadeVendida",
  inicio_vendas AS "inicioVendas",
  fim_vendas AS "fimVendas"
`;

const COLUNAS_INSCRICAO = `
  id,
  evento_id AS "eventoId",
  lote_ingresso_id AS "loteIngressoId",
  usuario_id AS "usuarioId",
  token_nfc AS "tokenNfc",
  status,
  checkin_em AS "checkinEm",
  criado_em AS "criadoEm"
`;

function converterData(valor, campo) {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) throw httpError(400, `${campo} inválida.`);
  return data;
}

async function criarLote(eventoId, organizadorId, dados = {}) {
  await eventService.buscarEventoDoOrganizador(eventoId, organizadorId);
  const { nome, preco, quantidadeTotal } = dados;
  const valor = Number(preco);
  const quantidade = Number(quantidadeTotal);
  if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150 ||
      !Number.isFinite(valor) || valor < 0 || valor > 99999999.99 ||
      !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 2147483647) {
    throw httpError(400, 'Nome, preço e quantidade total do lote são inválidos.');
  }

  const inicioVendas = converterData(dados.inicioVendas, 'Data inicial de vendas');
  const fimVendas = converterData(dados.fimVendas, 'Data final de vendas');
  if (fimVendas <= inicioVendas) {
    throw httpError(400, 'O fim das vendas deve ser posterior ao início.');
  }

  const resultado = await query(
    `INSERT INTO lotes_ingresso
      (evento_id, nome, preco, quantidade_total, inicio_vendas, fim_vendas)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUNAS_LOTE}`,
    [eventoId, nome.trim(), valor.toFixed(2), quantidade, inicioVendas, fimVendas],
  );
  return resultado.rows[0];
}

async function listarLotes(eventoId) {
  await eventService.obterPublico(eventoId);
  const resultado = await query(
    `SELECT ${COLUNAS_LOTE}
     FROM lotes_ingresso
     WHERE evento_id = $1
     ORDER BY inicio_vendas ASC`,
    [eventoId],
  );
  return resultado.rows;
}

async function comprar(loteIngressoId, usuarioId) {
  const agora = new Date();
  return withTransaction(async (client) => {
    const loteResultado = await client.query(
      `SELECT
         l.id,
         l.evento_id AS "eventoId",
         l.nome,
         l.preco,
         l.quantidade_total AS "quantidadeTotal",
         l.quantidade_vendida AS "quantidadeVendida",
         l.inicio_vendas AS "inicioVendas",
         l.fim_vendas AS "fimVendas",
         e.status AS "eventoStatus",
         e.titulo AS "eventoTitulo",
         e.data_inicio AS "eventoDataInicio",
         e.local AS "eventoLocal"
       FROM lotes_ingresso l
       JOIN eventos e ON e.id = l.evento_id
       WHERE l.id = $1
       FOR UPDATE OF l`,
      [loteIngressoId],
    );
    const lote = loteResultado.rows[0];
    if (!lote || !['PUBLICADO', 'AO_VIVO'].includes(lote.eventoStatus)) {
      throw httpError(404, 'Lote disponível não encontrado.');
    }
    if (agora < lote.inicioVendas || agora > lote.fimVendas) {
      throw httpError(400, 'Este lote não está dentro do período de vendas.');
    }
    if (lote.quantidadeVendida >= lote.quantidadeTotal) {
      throw httpError(409, 'Ingressos esgotados.');
    }

    const atualizado = await client.query(
      `UPDATE lotes_ingresso
       SET quantidade_vendida = quantidade_vendida + 1
       WHERE id = $1 AND quantidade_vendida < quantidade_total`,
      [lote.id],
    );
    if (atualizado.rowCount !== 1) {
      throw httpError(409, 'O último ingresso foi vendido. Tente outro lote.');
    }

    const inscricaoResultado = await client.query(
      `INSERT INTO inscricoes (evento_id, lote_ingresso_id, usuario_id, token_nfc)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUNAS_INSCRICAO}`,
      [lote.eventoId, lote.id, usuarioId, gerarTokenNfc()],
    );
    const inscricao = inscricaoResultado.rows[0];
    return {
      ...inscricao,
      evento: {
        id: lote.eventoId,
        titulo: lote.eventoTitulo,
        dataInicio: lote.eventoDataInicio,
        local: lote.eventoLocal,
      },
      loteIngresso: {
        id: lote.id,
        nome: lote.nome,
        preco: lote.preco,
      },
    };
  });
}

async function listarMinhasInscricoes(usuarioId) {
  const resultado = await query(
    `SELECT
       i.id,
       i.evento_id AS "eventoId",
       i.lote_ingresso_id AS "loteIngressoId",
       i.usuario_id AS "usuarioId",
       i.token_nfc AS "tokenNfc",
       i.status,
       i.checkin_em AS "checkinEm",
       i.criado_em AS "criadoEm",
       e.id AS "eventoRefId",
       e.titulo AS "eventoTitulo",
       e.data_inicio AS "eventoDataInicio",
       e.local AS "eventoLocal",
       l.id AS "loteRefId",
       l.nome AS "loteNome",
       l.preco AS "lotePreco"
     FROM inscricoes i
     JOIN eventos e ON e.id = i.evento_id
     JOIN lotes_ingresso l ON l.id = i.lote_ingresso_id
     WHERE i.usuario_id = $1
     ORDER BY i.criado_em DESC`,
    [usuarioId],
  );
  return resultado.rows.map((row) => ({
    id: row.id,
    eventoId: row.eventoId,
    loteIngressoId: row.loteIngressoId,
    usuarioId: row.usuarioId,
    tokenNfc: row.tokenNfc,
    status: row.status,
    checkinEm: row.checkinEm,
    criadoEm: row.criadoEm,
    evento: {
      id: row.eventoRefId,
      titulo: row.eventoTitulo,
      dataInicio: row.eventoDataInicio,
      local: row.eventoLocal,
    },
    loteIngresso: {
      id: row.loteRefId,
      nome: row.loteNome,
      preco: row.lotePreco,
    },
  }));
}

export { criarLote, listarLotes, comprar, listarMinhasInscricoes };
