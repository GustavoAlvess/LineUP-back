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

O cadastro público cria participantes. Para habilitar operações de organizador ou equipe,
atribua `ORGANIZADOR` ou `EQUIPE` ao perfil do usuário por um processo administrativo confiável.

## Rotas principais

- `POST /auth/cadastro` e `POST /auth/login`
- `GET /eventos` e `GET /eventos/:eventoId`; CRUD autenticado de organizador em `/eventos`
  (eventos próprios em `GET /eventos/gerenciar` e `/eventos/gerenciar/:eventoId`)
- Lotes e inscrições em `/ingressos`
- Programação e favoritos em `/programacao`
- `POST /checkin/validar` (organizador/equipe), com `token_nfc`, `nome_ponto_acesso` e `plataforma_dispositivo`
- `GET /relatorios/:eventoId` (organizador)

As tentativas de check-in com token desconhecido são registradas sem evento associado. Por isso,
a coluna `registros_checkin.evento_id` aceita `NULL` no SQL em `sql/schema.sql`.