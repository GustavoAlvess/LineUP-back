import prisma from '../prisma.js';
import { validarTokenNfc } from '../nfcCrypto.js';
import { httpError } from '../errors.js';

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

  const resultado = await prisma.$transaction(async (tx) => {
    const inscricao = validarTokenNfc(tokenNfc)
      ? await tx.inscricao.findUnique({
        where: { tokenNfc: tokenNfc.toLowerCase() },
        include: { evento: { select: { organizadorId: true } } },
      })
      : null;

    if (inscricao && usuario.perfil === 'ORGANIZADOR' &&
        inscricao.evento.organizadorId !== usuario.id) {
      throw httpError(403, 'Este ingresso não pertence a um evento seu.');
    }

    if (!inscricao || inscricao.status === 'CANCELADO') {
      await tx.registroCheckin.create({
        data: {
          eventoId: inscricao ? inscricao.eventoId : null,
          inscricaoId: inscricao ? inscricao.id : null,
          nomePontoAcesso: nomePontoAcesso.trim(),
          plataformaDispositivo: plataformaDispositivo || null,
          resultado: 'TOKEN_INVALIDO',
        },
      });
      return { resultado: 'TOKEN_INVALIDO' };
    }

    const atualizacao = inscricao.status === 'VALIDO'
      ? await tx.inscricao.updateMany({
        where: { id: inscricao.id, status: 'VALIDO' },
        data: { status: 'UTILIZADO', checkinEm: new Date() },
      })
      : { count: 0 };
    const checkinResultado = atualizacao.count === 1 ? 'SUCESSO' : 'JA_UTILIZADO';

    await tx.registroCheckin.create({
      data: {
        eventoId: inscricao.eventoId,
        inscricaoId: inscricao.id,
        nomePontoAcesso: nomePontoAcesso.trim(),
        plataformaDispositivo: plataformaDispositivo || null,
        resultado: checkinResultado,
      },
    });

    return { resultado: checkinResultado, eventoId: inscricao.eventoId };
  });

  if (resultado.resultado === 'TOKEN_INVALIDO') {
    throw httpError(404, 'Ingresso inválido.');
  }
  if (resultado.resultado === 'JA_UTILIZADO') {
    throw httpError(400, 'Este ingresso já foi utilizado.');
  }
  return resultado;
}

export { validar };