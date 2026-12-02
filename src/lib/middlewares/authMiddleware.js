import jwt from 'jsonwebtoken';

export function verificarToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function authMiddleware(req, res, next) {
  const authorization = req.headers.authorization;
  const partes = authorization ? authorization.trim().split(/\s+/) : [];
  const [scheme, token] = partes;

  if (partes.length !== 2 || scheme !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Autenticação necessária.' });
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('A variável JWT_SECRET não está configurada.'));
  }

  try {
    const payload = verificarToken(token);
    if (!payload.id || !payload.perfil) {
      return res.status(401).json({ erro: 'Token de autenticação inválido.' });
    }

    req.user = { id: payload.id, perfil: payload.perfil };
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ erro: 'Token de autenticação inválido ou expirado.' });
    }
    return next(error);
  }
}

export default authMiddleware;
