import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import { pathToFileURL } from 'node:url';
import rotas from './routes/index.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get('/', (req, res) => res.json({
  nome: 'LineUP API',
  status: 'online',
  health: '/health',
}));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use(rotas);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status = error.status ||
    (error.code === 'P2002' ? 409 :
      error.code === 'P2003' ? 409 :
        error.code === 'P2000' || error.code === 'P2023' ? 400 :
          error.code === 'P2025' ? 404 : 500);
  if (status >= 500) console.error(error);
  return res.status(status).json({
    erro: status >= 500 ? 'Erro interno do servidor.' : error.message,
  });
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`API LineUP disponível na porta ${port}.
    Acesse: http://localhost:${port}`));
}

export default app;