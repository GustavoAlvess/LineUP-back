import prisma from '../prisma.js';
import * as eventService from './eventService.js';

async function obter(eventoId, organizadorId) {
  const evento = await eventService.buscarEventoDoOrganizador(eventoId, organizadorId);
  const [lotes, totalCheckins, ultimosCheckins] = await Promise.all([
    prisma.loteIngresso.findMany({
      where: { eventoId },
      select: { preco: true, quantidadeVendida: true },
    }),
    prisma.registroCheckin.count({ where: { eventoId, resultado: 'SUCESSO' } }),
    prisma.registroCheckin.findMany({
      where: { eventoId },
      include: {
        inscricao: {
          select: { usuario: { select: { id: true, nome: true, email: true } } },
        },
      },
      orderBy: { lidoEm: 'desc' },
      take: 10,
    }),
  ]);

  const totalIngressosVendidos = lotes.reduce((total, lote) => total + lote.quantidadeVendida, 0);
  const faturamentoCentavos = lotes.reduce(
    (total, lote) => total + Math.round(Number(lote.preco) * 100) * lote.quantidadeVendida,
    0,
  );

  return {
    evento: { id: evento.id, titulo: evento.titulo },
    totalIngressosVendidos,
    totalCheckinsRealizados: totalCheckins,
    faturamentoTotal: (faturamentoCentavos / 100).toFixed(2),
    ultimosCheckins,
  };
}

export { obter };