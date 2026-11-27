import prisma from '../prisma.js';
import { gerarTokenNfc } from '../nfcCrypto.js';
import { httpError } from '../errors.js';
import * as eventService from './eventService.js';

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
  if (fimVendas <= inicioVendas) throw httpError(400, 'O fim das vendas deve ser posterior ao início.');

  return prisma.loteIngresso.create({
    data: {
      eventoId,
      nome: nome.trim(),
      preco: valor.toFixed(2),
      quantidadeTotal: quantidade,
      inicioVendas,
      fimVendas,
    },
  });
}

async function listarLotes(eventoId) {
  await eventService.obterPublico(eventoId);
  return prisma.loteIngresso.findMany({
    where: { eventoId },
    orderBy: { inicioVendas: 'asc' },
  });
}

async function comprar(loteIngressoId, usuarioId) {
  const agora = new Date();
  return prisma.$transaction(async (tx) => {
    const lote = await tx.loteIngresso.findUnique({
      where: { id: loteIngressoId },
      include: { evento: true },
    });
    if (!lote || !['PUBLICADO', 'AO_VIVO'].includes(lote.evento.status)) {
      throw httpError(404, 'Lote disponível não encontrado.');
    }
    if (agora < lote.inicioVendas || agora > lote.fimVendas) {
      throw httpError(400, 'Este lote não está dentro do período de vendas.');
    }
    if (lote.quantidadeVendida >= lote.quantidadeTotal) {
      throw httpError(409, 'Ingressos esgotados.');
    }

    const atualizado = await tx.loteIngresso.updateMany({
      where: { id: lote.id, quantidadeVendida: lote.quantidadeVendida },
      data: { quantidadeVendida: { increment: 1 } },
    });
    if (atualizado.count !== 1) {
      throw httpError(409, 'O último ingresso foi vendido. Tente outro lote.');
    }

    return tx.inscricao.create({
      data: {
        eventoId: lote.eventoId,
        loteIngressoId: lote.id,
        usuarioId,
        tokenNfc: gerarTokenNfc(),
      },
      include: {
        evento: { select: { id: true, titulo: true, dataInicio: true, local: true } },
        loteIngresso: { select: { id: true, nome: true, preco: true } },
      },
    });
  });
}

async function listarMinhasInscricoes(usuarioId) {
  return prisma.inscricao.findMany({
    where: { usuarioId },
    include: {
      evento: { select: { id: true, titulo: true, dataInicio: true, local: true } },
      loteIngresso: { select: { id: true, nome: true, preco: true } },
    },
    orderBy: { criadoEm: 'desc' },
  });
}

export { criarLote, listarLotes, comprar, listarMinhasInscricoes };