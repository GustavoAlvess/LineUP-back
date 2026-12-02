# LineUP API

API REST de eventos, ingressos, programação e check-in NFC, construída com Express e PostgreSQL (`pg`).

## Configuração

Crie um arquivo `.env` na raiz:

```env
# Use a URI do Session pooler do Supabase (porta 5432).
DATABASE_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@<POOLER_HOST>:5432/postgres"
JWT_SECRET="uma-chave-aleatoria-longa"
PORT=3000
```

Copie a URI do Session pooler em **Supabase → Connect** para `DATABASE_URL`. Se a senha tiver caracteres especiais, codifique-os para URL.

Instale as dependências. No pgAdmin, conecte ao banco do Supabase, abra o Query Tool e execute `sql/schema.sql` uma única vez em um schema `public` vazio. O script não apaga dados. Depois inicie a API:

```sh
npm install
npm run dev
```

O schema é administrado pelo SQL executado no pgAdmin; a API usa `pg` para acessar o PostgreSQL. Este projeto não mantém migrations automáticas.

Para habilitar upload de capas em um banco existente, execute `sql/adicionar_capa_evento.sql` antes de publicar a nova API. Capas de arquivo (JPG, PNG ou WebP de até 5 MB) são convertidas para WebP e armazenadas no PostgreSQL. Capas por link ficam registradas em `banner_url`.

O cadastro público cria participantes. Para habilitar operações de organizador ou equipe,
atribua `ORGANIZADOR` ou `EQUIPE` ao perfil do usuário por um processo administrativo confiável.

## Rotas principais

- `POST /auth/cadastro` e `POST /auth/login`
- `GET /eventos` e `GET /eventos/:eventoId`; CRUD autenticado de organizador em `/eventos`
  (eventos próprios em `GET /eventos/gerenciar` e `/eventos/gerenciar/:eventoId`)
- Lotes e inscrições em `/ingressos`
- Programação e favoritos em `/programacao`
- `POST /checkin/validar` (organizador/equipe), com `token_nfc`, `nome_ponto_acesso` e `plataforma_dispositivo`

O servidor disponibiliza Socket.IO em `/socket.io`. O monitor se conecta com `auth: { token, ponto }`, usando o JWT de organizador ou equipe e o nome do ponto de acesso. O evento `checkin:resultado` é entregue aos monitores da mesma conta e ponto. O evento inclui `liberado`, `resultado`, `mensagem` e, quando disponíveis, `eventoId` e `inscricaoId`. A API sinaliza as leituras processadas com o cabeçalho `X-LineUP-Leitura-Processada: 1`.
- `GET /relatorios/:eventoId` (organizador)

As tentativas de check-in com token desconhecido são registradas sem evento associado. Por isso,
a coluna `registros_checkin.evento_id` aceita `NULL` no SQL em `sql/schema.sql`.
