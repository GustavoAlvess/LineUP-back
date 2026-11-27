import prisma from '../prisma.js';
import * as eventService from './eventService.js';
import { httpError } from '../errors.js';

async function listar(eventoId) {
  await eventService.obterPublico(eventoId);
  return prisma.itemProgramacao.findMany({
    where: { eventoId },
    orderBy: { horarioInicio: 'asc' },
  });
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

  return prisma.itemProgramacao.create({
    data: {
      eventoId,
      titulo: titulo.trim(),
      palestranteOuAtracao: dados.palestranteOuAtracao || null,
      palcoOuSala: palcoOuSala.trim(),
      horarioInicio,
      horarioFim,
      capacidade,
    },
  });
}

async function favoritar(itemProgramacaoId, usuarioId) {
  const item = await prisma.itemProgramacao.findUnique({
    where: { id: itemProgramacaoId },
    select: { id: true },
  });
  if (!item) throw httpError(404, 'Item de programação não encontrado.');

  return prisma.agendaFavorito.upsert({
    where: { usuarioId_itemProgramacaoId: { usuarioId, itemProgramacaoId } },
    create: { usuarioId, itemProgramacaoId },
    update: {},
  });
}

async function desfavoritar(itemProgramacaoId, usuarioId) {
  await prisma.agendaFavorito.deleteMany({ where: { usuarioId, itemProgramacaoId } });
}

export { listar, criar, favoritar, desfavoritar };