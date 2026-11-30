import { query } from '../db.js';
import * as eventService from './eventService.js';

async function obter(eventoId, organizadorId) {
  const evento = await eventService.buscarEventoDoOrganizador(eventoId, organizadorId);
  const [lotesResultado, checkinsResultado, ultimosCheckinsResultado] = await Promise.all([
    query(
      `SELECT preco, quantidade_vendida AS "quantidadeVendida"
       FROM lotes_ingresso
       WHERE evento_id = $1`,
      [eventoId],
    ),
    query(
      `SELECT COUNT(*) AS total
       FROM registros_checkin
       WHERE evento_id = $1 AND resultado = 'SUCESSO'`,
      [eventoId],
    ),
    query(
      `SELECT
         rc.id,
         rc.evento_id AS "eventoId",
         rc.inscricao_id AS "inscricaoId",
         rc.nome_ponto_acesso AS "nomePontoAcesso",
         rc.plataforma_dispositivo AS "plataformaDispositivo",
         rc.resultado,
         rc.lido_em AS "lidoEm",
         CASE
           WHEN u.id IS NULL THEN NULL
           ELSE json_build_object(
             'usuario',
             json_build_object('id', u.id, 'nome', u.nome, 'email', u.email)
           )
         END AS inscricao
       FROM registros_checkin rc
       LEFT JOIN inscricoes i ON i.id = rc.inscricao_id
       LEFT JOIN usuarios u ON u.id = i.usuario_id
       WHERE rc.evento_id = $1
       ORDER BY rc.lido_em DESC
       LIMIT 10`,
      [eventoId],
    ),
  ]);

  const lotes = lotesResultado.rows;
  const totalIngressosVendidos = lotes.reduce(
    (total, lote) => total + lote.quantidadeVendida,
    0,
  );
  const faturamentoCentavos = lotes.reduce(
    (total, lote) => total + Math.round(Number(lote.preco) * 100) * lote.quantidadeVendida,
    0,
  );

  return {
    evento: { id: evento.id, titulo: evento.titulo },
    totalIngressosVendidos,
    totalCheckinsRealizados: Number(checkinsResultado.rows[0].total),
    faturamentoTotal: (faturamentoCentavos / 100).toFixed(2),
    ultimosCheckins: ultimosCheckinsResultado.rows,
  };
}

export { obter };
