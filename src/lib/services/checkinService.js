import { withTransaction } from '../db.js';
import { validarTokenNfc } from '../nfcCrypto.js';
import { httpError } from '../errors.js';

function acessoNegado(status, mensagem, dados) {
  return Object.assign(httpError(status, mensagem), { checkin: dados });
}

async function validar(dados = {}, usuario) {
  const { token_nfc: tokenNfc, nome_ponto_acesso: nomePontoAcesso,
    plataforma_dispositivo: plataformaDispositivo } = dados;

  if (typeof tokenNfc !== 'string' || typeof nomePontoAcesso !== 'string' ||
      !nomePontoAcesso.trim() || nomePontoAcesso.trim().length > 150) {
    throw httpError(400, 'token_nfc e nome_ponto_acesso são obrigatórios.');
  }
  if (plataformaDispositivo !== undefined && plataformaDispositivo !== null &&
      (typeof plataformaDispositivo !== 'string' || plataformaDispositivo.length > 50)) {
    throw httpError(400, 'plataforma_dispositivo inválida.');
  }

  const resultado = await withTransaction(async (client) => {
    const inscricaoResultado = validarTokenNfc(tokenNfc)
      ? await client.query(
        `SELECT
           i.id,
           i.evento_id AS "eventoId",
           i.status,
           e.organizador_id AS "organizadorId"
         FROM inscricoes i
         JOIN eventos e ON e.id = i.evento_id
         WHERE i.token_nfc = $1
         FOR UPDATE OF i`,
        [tokenNfc.toLowerCase()],
      )
      : { rows: [] };
    const inscricao = inscricaoResultado.rows[0];

    if (inscricao && usuario.perfil === 'ORGANIZADOR' &&
        inscricao.organizadorId !== usuario.id) {
      throw acessoNegado(403, 'Este ingresso não pertence a um evento seu.', {
        resultado: 'SEM_PERMISSAO',
      });
    }

    if (!inscricao || inscricao.status === 'CANCELADO') {
      await client.query(
        `INSERT INTO registros_checkin
          (evento_id, inscricao_id, nome_ponto_acesso, plataforma_dispositivo, resultado)
         VALUES ($1, $2, $3, $4, 'TOKEN_INVALIDO')`,
        [
          inscricao ? inscricao.eventoId : null,
          inscricao ? inscricao.id : null,
          nomePontoAcesso.trim(),
          plataformaDispositivo || null,
        ],
      );
      return { resultado: 'TOKEN_INVALIDO', eventoId: inscricao?.eventoId, inscricaoId: inscricao?.id };
    }

    const atualizacao = inscricao.status === 'VALIDO'
      ? await client.query(
        `UPDATE inscricoes
         SET status = 'UTILIZADO', checkin_em = $2
         WHERE id = $1 AND status = 'VALIDO'`,
        [inscricao.id, new Date()],
      )
      : { rowCount: 0 };
    const checkinResultado = atualizacao.rowCount === 1 ? 'SUCESSO' : 'JA_UTILIZADO';

    await client.query(
      `INSERT INTO registros_checkin
        (evento_id, inscricao_id, nome_ponto_acesso, plataforma_dispositivo, resultado)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        inscricao.eventoId,
        inscricao.id,
        nomePontoAcesso.trim(),
        plataformaDispositivo || null,
        checkinResultado,
      ],
    );

    return { resultado: checkinResultado, eventoId: inscricao.eventoId, inscricaoId: inscricao.id };
  });

  if (resultado.resultado === 'TOKEN_INVALIDO') {
    throw acessoNegado(404, 'Ingresso inválido.', resultado);
  }
  if (resultado.resultado === 'JA_UTILIZADO') {
    throw acessoNegado(400, 'Este ingresso já foi utilizado.', resultado);
  }
  return resultado;
}

export { validar };
