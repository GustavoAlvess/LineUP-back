import { Server } from 'socket.io';
import { verificarToken } from './middlewares/authMiddleware.js';

function salaDoMonitor(usuarioId, ponto) {
  return JSON.stringify([usuarioId, ponto.trim().toLowerCase()]);
}

export function conectarMonitor(server) {
  const io = new Server(server, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const { token, ponto } = socket.handshake.auth;
    let usuario;
    try {
      usuario = verificarToken(token);
    } catch {
      return next(new Error('Sessão inválida ou expirada. Entre novamente.'));
    }

    if (!usuario.id || !['ORGANIZADOR', 'EQUIPE'].includes(usuario.perfil)) {
      return next(new Error('Seu perfil não pode acompanhar a portaria.'));
    }
    if (typeof ponto !== 'string' || !ponto.trim() || ponto.trim().length > 150) {
      return next(new Error('Informe um ponto de acesso válido.'));
    }

    socket.data.sala = salaDoMonitor(usuario.id, ponto);
    socket.data.exp = usuario.exp;
    return next();
  });

  io.on('connection', (socket) => {
    socket.join(socket.data.sala);
    if (!socket.data.exp) return;
    const expirar = () => {
      const restante = socket.data.exp * 1000 - Date.now();
      if (restante <= 0) {
        socket.emit('monitor:sessao-expirada');
        socket.disconnect();
        return;
      }
      timer = setTimeout(expirar, Math.min(restante, 2_147_483_647));
    };
    let timer;
    socket.once('disconnect', () => clearTimeout(timer));
    expirar();
  });

  return (usuarioId, ponto, resultado) => {
    io.to(salaDoMonitor(usuarioId, ponto)).emit('checkin:resultado', resultado);
  };
}
