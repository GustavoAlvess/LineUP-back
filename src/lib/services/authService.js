import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';
import { httpError } from '../errors.js';

function criarToken(usuario) {
  if (!process.env.JWT_SECRET) {
    throw new Error('A variável JWT_SECRET não está configurada.');
  }

  return jwt.sign(
    { id: usuario.id, perfil: usuario.perfil },
    process.env.JWT_SECRET,
    { expiresIn: '1d' },
  );
}

async function registrar({ nome, email, senha } = {}) {
  if (!nome || !email || !senha) {
    throw httpError(400, 'Nome, e-mail e senha são obrigatórios.');
  }
  if (typeof senha !== 'string' || senha.length < 8 || Buffer.byteLength(senha, 'utf8') > 72) {
    throw httpError(400, 'A senha deve ter entre 8 e 72 bytes.');
  }
  if (typeof email !== 'string' || typeof nome !== 'string') {
    throw httpError(400, 'Nome e e-mail devem ser textos válidos.');
  }

  const nomeNormalizado = nome.trim();
  const emailNormalizado = email.trim().toLowerCase();
  if (!nomeNormalizado || nomeNormalizado.length > 255 || emailNormalizado.length > 255 ||
      !emailNormalizado.includes('@')) {
    throw httpError(400, 'Nome ou e-mail inválido.');
  }
  const existente = await prisma.usuario.findUnique({ where: { email: emailNormalizado } });
  if (existente) {
    throw httpError(409, 'Já existe uma conta com este e-mail.');
  }

  const usuario = await prisma.usuario.create({
    data: {
      nome: nomeNormalizado,
      email: emailNormalizado,
      senhaHash: await bcrypt.hash(senha, 12),
      perfil: 'PARTICIPANTE',
    },
    select: { id: true, nome: true, email: true, perfil: true },
  });

  return { token: criarToken(usuario), usuario };
}

async function autenticar({ email, senha } = {}) {
  if (typeof email !== 'string' || typeof senha !== 'string') {
    throw httpError(400, 'E-mail e senha são obrigatórios.');
  }

  const usuario = await prisma.usuario.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  const senhaValida = usuario && await bcrypt.compare(senha, usuario.senhaHash);

  if (!senhaValida) {
    throw httpError(401, 'E-mail ou senha inválidos.');
  }

  const dadosUsuario = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
  };
  return { token: criarToken(dadosUsuario), usuario: dadosUsuario };
}

export { registrar, autenticar };