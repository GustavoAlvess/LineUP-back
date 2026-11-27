const PERFIS = ['PARTICIPANTE', 'ORGANIZADOR', 'EQUIPE'];

function roleMiddleware(...perfisPermitidos) {
  const perfisInvalidos = perfisPermitidos.filter((perfil) => !PERFIS.includes(perfil));
  if (perfisInvalidos.length) {
    throw new Error(`Perfil inválido: ${perfisInvalidos.join(', ')}`);
  }

  return (req, res, next) => {
    if (!req.user || !perfisPermitidos.includes(req.user.perfil)) {
      return res.status(403).json({ erro: 'Você não tem permissão para esta operação.' });
    }
    return next();
  };
}

export default roleMiddleware;