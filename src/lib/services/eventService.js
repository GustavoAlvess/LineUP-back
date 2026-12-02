import { query, withTransaction } from '../db.js';
import { httpError } from '../errors.js';
import { randomUUID } from 'node:crypto';
import { validarLinkCapa } from '../capaEvento.js';

const STATUS_EVENTO = ['RASCUNHO', 'PUBLICADO', 'AO_VIVO', 'FINALIZADO'];
const COLUNAS_EVENTO = `
  id,
  organizador_id AS "organizadorId",
  titulo,
  slug,
  descricao,
  categoria,
  banner_url AS "bannerUrl",
  local,
  data_inicio AS "dataInicio",
  data_fim AS "dataFim",
  status,
  criado_em AS "criadoEm"
`;

function slugify(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function validarDatas(dataInicio, dataFim) {
  const inicio = new Date(dataInicio);
  const fim = new Date(dataFim);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime()) || fim <= inicio) {
    throw httpError(400, 'As datas do evento são inválidas.');
  }
  return { dataInicio: inicio, dataFim: fim };
}

async function buscarEventoDoOrganizador(eventoId, organizadorId) {
  const resultado = await query(
    `SELECT ${COLUNAS_EVENTO}
     FROM eventos
     WHERE id = $1 AND organizador_id = $2`,
    [eventoId, organizadorId],
  );
  const evento = resultado.rows[0];
  if (!evento) {
    throw httpError(404, 'Evento não encontrado.');
  }
  return evento;
}

async function listarPublicos() {
  const resultado = await query(
    `SELECT ${COLUNAS_EVENTO}
     FROM eventos
     WHERE status IN ('PUBLICADO', 'AO_VIVO')
     ORDER BY data_inicio ASC`,
  );
  return resultado.rows;
}

async function listarDoOrganizador(organizadorId) {
  const resultado = await query(
    `SELECT ${COLUNAS_EVENTO}
     FROM eventos
     WHERE organizador_id = $1
     ORDER BY criado_em DESC`,
    [organizadorId],
  );
  return resultado.rows;
}

async function obterPublico(eventoId) {
  const resultado = await query(
    `SELECT ${COLUNAS_EVENTO}
     FROM eventos
     WHERE id = $1 AND status IN ('PUBLICADO', 'AO_VIVO')`,
    [eventoId],
  );
  const evento = resultado.rows[0];
  if (!evento) {
    throw httpError(404, 'Evento não encontrado.');
  }
  return evento;
}

async function obterDoOrganizador(eventoId, organizadorId) {
  return buscarEventoDoOrganizador(eventoId, organizadorId);
}

async function obterCapa(capaId) {
  if (!/^[0-9a-f-]{36}$/.test(capaId)) throw httpError(404, 'Capa não encontrada.');
  const resultado = await query(
    'SELECT capa_imagem FROM eventos WHERE banner_url = $1 AND capa_imagem IS NOT NULL',
    [`/eventos/capas/${capaId}`],
  );
  if (!resultado.rows[0]) throw httpError(404, 'Capa não encontrada.');
  return resultado.rows[0].capa_imagem;
}

async function criar(organizadorId, dados = {}, capa) {
  const { titulo, categoria, local, dataInicio, dataFim } = dados;
  if (![titulo, categoria, local].every((valor) => typeof valor === 'string' && valor.trim())) {
    throw httpError(400, 'Título, categoria e local são obrigatórios.');
  }
  if (titulo.trim().length > 255 || categoria.trim().length > 100 || local.trim().length > 255) {
    throw httpError(400, 'Título, categoria ou local excede o limite permitido.');
  }
  const datas = validarDatas(dataInicio, dataFim);
  const slug = typeof dados.slug === 'string' && dados.slug.trim()
    ? slugify(dados.slug)
    : slugify(titulo);
  if (!slug || slug.length > 255) {
    throw httpError(400, 'Não foi possível gerar um slug válido para o evento.');
  }
  if (dados.descricao !== undefined && dados.descricao !== null &&
      typeof dados.descricao !== 'string') {
    throw httpError(400, 'Descrição inválida.');
  }
  const bannerUrl = capa ? `/eventos/capas/${randomUUID()}` : validarLinkCapa(dados.bannerUrl);

  const resultado = await query(
    `INSERT INTO eventos
      (organizador_id, titulo, slug, descricao, categoria, banner_url, local, data_inicio, data_fim, capa_imagem)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${COLUNAS_EVENTO}`,
    [
      organizadorId,
      titulo.trim(),
      slug,
      dados.descricao || null,
      categoria.trim(),
      bannerUrl,
      local.trim(),
      datas.dataInicio,
      datas.dataFim,
      capa ?? null,
    ],
  );
  return resultado.rows[0];
}

async function atualizar(eventoId, organizadorId, dados = {}, capa) {
  const evento = await buscarEventoDoOrganizador(eventoId, organizadorId);
  const data = {};
  const camposTexto = ['titulo', 'categoria', 'local'];

  for (const campo of camposTexto) {
    if (dados[campo] !== undefined) {
      if (typeof dados[campo] !== 'string' || !dados[campo].trim()) {
        throw httpError(400, `${campo} deve ser um texto não vazio.`);
      }
      const limite = campo === 'categoria' ? 100 : 255;
      if (dados[campo].trim().length > limite) {
        throw httpError(400, `${campo} excede o limite permitido.`);
      }
      data[campo] = dados[campo].trim();
    }
  }
  if (dados.descricao !== undefined) {
    if (dados.descricao !== null && typeof dados.descricao !== 'string') {
      throw httpError(400, 'Descrição inválida.');
    }
    data.descricao = dados.descricao || null;
  }
  if (capa || dados.bannerUrl !== undefined) {
    data.bannerUrl = capa ? `/eventos/capas/${randomUUID()}` : validarLinkCapa(dados.bannerUrl);
    data.capaImagem = capa ?? null;
  }
  if (dados.slug !== undefined || dados.titulo !== undefined) {
    const slug = slugify(dados.slug || dados.titulo || evento.titulo);
    if (!slug || slug.length > 255) throw httpError(400, 'Slug inválido.');
    data.slug = slug;
  }
  if (dados.status !== undefined) {
    if (!STATUS_EVENTO.includes(dados.status)) throw httpError(400, 'Status de evento inválido.');
    data.status = dados.status;
  }

  const inicio = dados.dataInicio === undefined ? evento.dataInicio : dados.dataInicio;
  const fim = dados.dataFim === undefined ? evento.dataFim : dados.dataFim;
  if (dados.dataInicio !== undefined || dados.dataFim !== undefined) {
    const datas = validarDatas(inicio, fim);
    data.dataInicio = datas.dataInicio;
    data.dataFim = datas.dataFim;
  }

  const nomesColunas = {
    titulo: 'titulo',
    categoria: 'categoria',
    local: 'local',
    descricao: 'descricao',
    bannerUrl: 'banner_url',
    capaImagem: 'capa_imagem',
    slug: 'slug',
    status: 'status',
    dataInicio: 'data_inicio',
    dataFim: 'data_fim',
  };
  const valores = [];
  const atribuicoes = Object.entries(data).map(([campo, valor]) => {
    valores.push(valor);
    return `${nomesColunas[campo]} = $${valores.length}`;
  });
  if (!atribuicoes.length) return evento;

  valores.push(evento.id);
  const resultado = await query(
    `UPDATE eventos
     SET ${atribuicoes.join(', ')}
     WHERE id = $${valores.length}
     RETURNING ${COLUNAS_EVENTO}`,
    valores,
  );
  if (!resultado.rows[0]) throw httpError(404, 'Evento não encontrado.');
  return resultado.rows[0];
}

async function remover(eventoId, organizadorId) {
  const evento = await buscarEventoDoOrganizador(eventoId, organizadorId);
  await withTransaction(async (client) => {
    const resultado = await client.query(
      `SELECT
         (SELECT COUNT(*) FROM inscricoes WHERE evento_id = $1) AS inscricoes,
         (SELECT COUNT(*) FROM registros_checkin WHERE evento_id = $1) AS checkins`,
      [evento.id],
    );
    const { inscricoes, checkins } = resultado.rows[0];
    if (Number(inscricoes) || Number(checkins)) {
      throw httpError(409, 'Eventos com ingressos ou check-ins não podem ser removidos.');
    }
    const removido = await client.query('DELETE FROM eventos WHERE id = $1', [evento.id]);
    if (removido.rowCount !== 1) throw httpError(404, 'Evento não encontrado.');
  });
}

export {
  obterCapa,
  listarPublicos,
  listarDoOrganizador,
  obterPublico,
  obterDoOrganizador,
  buscarEventoDoOrganizador,
  criar,
  atualizar,
  remover,
};
