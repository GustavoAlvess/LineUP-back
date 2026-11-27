# Plano de testes da API LineUP no Postman

## 1. Preparação

1. No painel do Supabase, abra **Connect** e copie a URI do **Session pooler** do projeto de teste.
2. Em uma rede IPv4, configure `DATABASE_URL` e `DIRECT_URL` com essa mesma URI de Session pooler, porta `5432`. A conexão Direct só é acessível em rede IPv6 ou com o add-on IPv4. Não use `localhost` e não compartilhe a senha do banco.
3. Aplique o schema ao banco:

   ```sh
   npx prisma migrate dev --name init
   ```

4. Inicie a API:

   ```sh
   npm run dev
   ```

5. No Postman, crie um environment chamado `LineUP Supabase` com estas variáveis:

   | Variável | Valor inicial |
   | --- | --- |
   | `baseUrl` | `http://localhost:3000` |
   | `participantToken` | vazio |
   | `organizerToken` | vazio |
   | `teamToken` | vazio |
   | `eventoId` | vazio |
   | `loteId` | vazio |
   | `inscricaoId` | vazio |
   | `tokenNfc` | vazio |
   | `itemId` | vazio |

Use **Authorization > Bearer Token** com a variável adequada em cada requisição protegida. Não compartilhe nem exporte o `.env` com segredos.

Se o Prisma mostrar `Can't reach database server`, confirme que ambas as variáveis contêm a URI de Session pooler correta para uma rede IPv4.

## 2. Disponibilidade da API

| Método | URL | Esperado |
| --- | --- | --- |
| `GET` | `{{baseUrl}}/` | `200`, JSON com `nome: "LineUP API"` |
| `GET` | `{{baseUrl}}/health` | `200`, `{"status":"ok"}` |

## 3. Cadastro, login e perfis

### Criar participante

`POST {{baseUrl}}/auth/cadastro`

```json
{
  "nome": "Participante Teste",
  "email": "participante@teste.com",
  "senha": "SenhaTeste123"
}
```

Esperado: `201`. Em **Scripts > Post-response**, salve o token:

```javascript
const body = pm.response.json();
pm.environment.set("participantToken", body.token);
```

### Criar organizador e equipe

Cadastre outros usuários com e-mails diferentes. O cadastro público sempre cria o perfil `PARTICIPANTE`. Em um banco local de teste, promova as outras contas:

```sql
UPDATE usuarios
SET perfil = 'ORGANIZADOR'
WHERE email = 'organizador@teste.com';

UPDATE usuarios
SET perfil = 'EQUIPE'
WHERE email = 'equipe@teste.com';
```

Faça login depois da promoção para receber JWTs com os perfis atualizados.

`POST {{baseUrl}}/auth/login`

```json
{
  "email": "organizador@teste.com",
  "senha": "SenhaTeste123"
}
```

Salve `body.token` em `organizerToken`; repita para salvar `teamToken`.

### Casos negativos de autenticação

- Cadastro com o mesmo e-mail: `409`.
- Senha com menos de 8 caracteres: `400`.
- Login com senha errada: `401`.
- Chamada protegida sem token: `401`.
- Participante tentando uma ação exclusiva de organizador/equipe: `403`.

## 4. Eventos

### Criar evento

`POST {{baseUrl}}/eventos` — Bearer `{{organizerToken}}`

```json
{
  "titulo": "Evento Postman",
  "categoria": "Tecnologia",
  "local": "São Paulo",
  "dataInicio": "2026-12-10T18:00:00.000Z",
  "dataFim": "2026-12-10T23:00:00.000Z",
  "descricao": "Evento de teste"
}
```

Esperado: `201`. Salve o ID:

```javascript
pm.environment.set("eventoId", pm.response.json().id);
```

### Publicar e consultar

1. `PUT {{baseUrl}}/eventos/{{eventoId}}` — Bearer `{{organizerToken}}`

   ```json
   { "status": "PUBLICADO" }
   ```

2. `GET {{baseUrl}}/eventos` — o evento deve aparecer na lista pública.
3. `GET {{baseUrl}}/eventos/{{eventoId}}` — deve retornar o evento.
4. `GET {{baseUrl}}/eventos/gerenciar` — Bearer `{{organizerToken}}`; lista os eventos próprios.
5. `GET {{baseUrl}}/eventos/gerenciar/{{eventoId}}` — Bearer `{{organizerToken}}`; retorna o evento próprio.

Casos negativos: datas inválidas ou fim anterior ao início (`400`), slug duplicado (`409`) e tentativa de alterar evento de outro organizador (`404`).

## 5. Lotes e inscrições

### Criar e listar lote

`POST {{baseUrl}}/ingressos/eventos/{{eventoId}}/lotes` — Bearer `{{organizerToken}}`

```json
{
  "nome": "Lote de teste",
  "preco": 50,
  "quantidadeTotal": 2,
  "inicioVendas": "2026-01-01T00:00:00.000Z",
  "fimVendas": "2026-12-09T23:59:59.000Z"
}
```

Esperado: `201`. Salve o ID:

```javascript
pm.environment.set("loteId", pm.response.json().id);
```

`GET {{baseUrl}}/ingressos/eventos/{{eventoId}}/lotes` deve listar o lote.

### Comprar ingresso

`POST {{baseUrl}}/ingressos/lotes/{{loteId}}/comprar` — Bearer `{{participantToken}}`

Esperado: `201`. Salve os dados da inscrição:

```javascript
const body = pm.response.json();
pm.environment.set("inscricaoId", body.id);
pm.environment.set("tokenNfc", body.tokenNfc);
```

`GET {{baseUrl}}/ingressos/minhas-inscricoes` — Bearer `{{participantToken}}` — deve incluir a inscrição.

Casos negativos:

- Comprar fora do período do lote: `400`.
- Comprar lote esgotado: `409`.
- Comprar sem token: `401`.
- Comprar como organizador: `403`.

## 6. Programação e favoritos

### Criar item de programação

`POST {{baseUrl}}/programacao/eventos/{{eventoId}}` — Bearer `{{organizerToken}}`

```json
{
  "titulo": "Palestra de teste",
  "palestranteOuAtracao": "Pessoa Teste",
  "palcoOuSala": "Sala A",
  "horarioInicio": "2026-12-10T19:00:00.000Z",
  "horarioFim": "2026-12-10T20:00:00.000Z",
  "capacidade": 100
}
```

Esperado: `201`. Salve o ID com `pm.environment.set("itemId", pm.response.json().id)`.

### Listar e favoritar

1. `GET {{baseUrl}}/programacao/eventos/{{eventoId}}` — o item deve aparecer.
2. `POST {{baseUrl}}/programacao/itens/{{itemId}}/favoritos` — Bearer `{{participantToken}}`; esperado `201`.
3. Repita o POST para confirmar que favoritar novamente não duplica o registro.
4. `DELETE {{baseUrl}}/programacao/itens/{{itemId}}/favoritos` — Bearer `{{participantToken}}`; esperado `204`.

## 7. Check-in NFC

### Check-in válido

`POST {{baseUrl}}/checkin/validar` — Bearer `{{teamToken}}` ou `{{organizerToken}}` do evento

```json
{
  "token_nfc": "{{tokenNfc}}",
  "nome_ponto_acesso": "Entrada principal",
  "plataforma_dispositivo": "Android"
}
```

Esperado: `200`, resultado `SUCESSO`. Consulte novamente `GET /ingressos/minhas-inscricoes`: a inscrição deve estar `UTILIZADO` e ter `checkinEm`.

### Casos negativos

- Reenviar o mesmo token: `400` (`JA_UTILIZADO`).
- Enviar um token inexistente de 64 caracteres hexadecimais: `404` (`TOKEN_INVALIDO`).
- Enviar corpo sem `token_nfc` ou `nome_ponto_acesso`: `400`.
- Tentar check-in sem token JWT: `401`.
- Organizador tentar validar ingresso de evento alheio: `403`.

O schema deixa `RegistroCheckin.eventoId` opcional para registrar tentativas com tokens inexistentes. A migration correspondente precisa estar aplicada para esse caso.

## 8. Relatórios e remoção

`GET {{baseUrl}}/relatorios/{{eventoId}}` — Bearer `{{organizerToken}}`

Confira `totalIngressosVendidos`, `totalCheckinsRealizados`, `faturamentoTotal` e `ultimosCheckins`. O total de check-ins realizados deve contar apenas resultados `SUCESSO`.

Por fim, teste `DELETE {{baseUrl}}/eventos/{{eventoId}}`:

- Evento com inscrições ou check-ins: esperado `409`.
- Para testar remoção bem-sucedida, crie outro evento sem inscrições/check-ins e remova-o como seu organizador.

## 9. Critérios de conclusão

- Requisições públicas respondem sem JWT; rotas protegidas rejeitam ausência de token.
- Perfis incorretos recebem `403` e organizadores só acessam seus próprios eventos.
- Mensagens de validação e regra de negócio são retornadas sem expor detalhes internos.
- Compra incrementa quantidade vendida e gera um `tokenNfc` único.
- Check-in altera o status uma única vez e registra o resultado.
- Relatório reflete as vendas e os check-ins de sucesso.
