# LineUP API

API REST de eventos, ingressos, programação e check-in NFC, construída com Express e Prisma.

## Configuração

Crie um arquivo `.env` na raiz:

```env
# Runtime: use a URI do Session pooler (porta 5432).
DATABASE_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@<POOLER_HOST>:5432/postgres"
# Opcional: Prisma Migrate usa esta URI quando definida; caso contrário, usa DATABASE_URL.
DIRECT_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@<POOLER_HOST>:5432/postgres"
JWT_SECRET="uma-chave-aleatoria-longa"
PORT=3000
```

Copie a URI do Session pooler em **Supabase → Connect** para `DATABASE_URL`. Em redes IPv4, use essa mesma URI em `DIRECT_URL` ou deixe a variável definida apenas como `DATABASE_URL`. A conexão Direct só deve ser usada em rede IPv6 ou com o add-on IPv4. Se a senha tiver caracteres especiais, codifique-os para URL.

Instale as dependências e crie/atualize o banco:

```sh
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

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
`RegistroCheckin.eventoId` é opcional no schema e o banco deve receber essa alteração via migration.