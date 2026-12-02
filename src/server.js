import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { statusHttpDoErro } from './lib/errors.js';
import rotas from './routes/index.js';
import { conectarMonitor } from './lib/checkinMonitor.js';

const app = express();

app.use(cors({ exposedHeaders: ['X-LineUP-Leitura-Processada'] }));
app.use(express.json({ limit: '1mb' }));
app.get('/', (req, res) => res.send('API funcionando 🚀'));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use(rotas);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status = statusHttpDoErro(error);
  if (status >= 500) console.error(error);
  return res.status(status).json({
    erro: status >= 500 ? 'Erro interno do servidor.' : error.message,
  });
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer(app);
  app.locals.publicarCheckin = conectarMonitor(server);
  server.listen(port, () => console.log(`API LineUP disponível na porta ${port}.`));
}

export default app;
