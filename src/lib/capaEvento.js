import multer from 'multer';
import sharp from 'sharp';
import { httpError } from './errors.js';

const receber = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1 },
}).single('capa');

export function receberCapa(req, res, next) {
  if (!req.is('multipart/form-data')) return next();
  receber(req, res, (erro) => {
    if (erro?.code === 'LIMIT_FILE_SIZE') return next(httpError(413, 'Escolha uma imagem de até 5 MB.'));
    if (erro) return next(httpError(400, 'Não foi possível receber o arquivo da capa.'));
    try {
      req.body = JSON.parse(req.body.dados);
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || !req.file) {
        return next(httpError(400, 'Informe os dados do evento e o arquivo da capa.'));
      }
    } catch {
      return next(httpError(400, 'Os dados do evento são inválidos.'));
    }
    return next();
  });
}

export async function prepararCapa(arquivo) {
  if (!arquivo) return undefined;
  try {
    const imagem = sharp(arquivo.buffer, { limitInputPixels: 25_000_000 });
    const { format } = await imagem.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Formato inválido');
    return await imagem.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 }).toBuffer();
  } catch {
    throw httpError(400, 'Envie uma imagem JPG, PNG ou WebP válida, com até 25 megapixels.');
  }
}

export function validarLinkCapa(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  const url = typeof valor === 'string' && valor.length <= 500 && URL.canParse(valor.trim())
    ? new URL(valor.trim())
    : null;
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw httpError(400, 'Informe um link HTTP ou HTTPS válido para a capa.');
  }
  return valor.trim();
}
