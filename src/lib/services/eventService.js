import prisma from '../prisma.js';
import { httpError } from '../errors.js';

const STATUS_EVENTO = ['RASCUNHO', 'PUBLICADO', 'AO_VIVO', 'FINALIZADO'];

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
  const evento = await prisma.evento.findFirst({
    where: { id: eventoId, organizadorId },
  });
  if (!evento) {
    throw httpError(404, 'Evento não encontrado.');
  }
  return evento;
}

async function listarPublicos() {
  return prisma.evento.findMany({
    where: { status: { in: ['PUBLICADO', 'AO_VIVO'] } },
    orderBy: { dataInicio: 'asc' },
  });
}

async function listarDoOrganizador(organizadorId) {
  return prisma.evento.findMany({
    where: { organizadorId },
    orderBy: { criadoEm: 'desc' },
  });
}

async function obterPublico(eventoId) {
  const evento = await prisma.evento.findFirst({
    where: { id: eventoId, status: { in: ['PUBLICADO', 'AO_VIVO'] } },
  });
  if (!evento) {
    throw httpError(404, 'Evento não encontrado.');
  }
  return evento;
}

async function obterDoOrganizador(eventoId, organizadorId) {
  return buscarEventoDoOrganizador(eventoId, organizadorId);
}

async function criar(organizadorId, dados = {}) {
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
  if (dados.bannerUrl !== undefined && dados.bannerUrl !== null &&
      (typeof dados.bannerUrl !== 'string' || dados.bannerUrl.length > 500)) {
    throw httpError(400, 'URL do banner inválida.');
  }

  return prisma.evento.create({
    data: {
      organizadorId,
      titulo: titulo.trim(),
      slug,
      descricao: dados.descricao || null,
      categoria: categoria.trim(),
      bannerUrl: dados.bannerUrl || null,
      local: local.trim(),
      ...datas,
    },
  });
}

async function atualizar(eventoId, organizadorId, dados = {}) {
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
  for (const [campo, limite] of [['descricao', null], ['bannerUrl', 500]]) {
    if (dados[campo] !== undefined) {
      if (dados[campo] !== null &&
          (typeof dados[campo] !== 'string' ||
           (limite !== null && dados[campo].length > limite))) {
        throw httpError(400, `${campo} inválido.`);
      }
      data[campo] = dados[campo] || null;
    }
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
    Object.assign(data, validarDatas(inicio, fim));
  }

  return prisma.evento.update({ where: { id: evento.id }, data });
}

async function remover(eventoId, organizadorId) {
  const evento = await buscarEventoDoOrganizador(eventoId, organizadorId);
  await prisma.$transaction(async (tx) => {
    const [inscricoes, checkins] = await Promise.all([
      tx.inscricao.count({ where: { eventoId: evento.id } }),
      tx.registroCheckin.count({ where: { eventoId: evento.id } }),
    ]);
    if (inscricoes || checkins) {
      throw httpError(409, 'Eventos com ingressos ou check-ins não podem ser removidos.');
    }
    await tx.evento.delete({ where: { id: evento.id } });
  });
}

export {
  listarPublicos,
  listarDoOrganizador,
  obterPublico,
  obterDoOrganizador,
  buscarEventoDoOrganizador,
  criar,
  atualizar,
  remover,
};