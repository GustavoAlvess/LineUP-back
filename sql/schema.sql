BEGIN;

CREATE TYPE public."PerfilUsuario" AS ENUM ('PARTICIPANTE', 'ORGANIZADOR', 'EQUIPE');
CREATE TYPE public."StatusEvento" AS ENUM ('RASCUNHO', 'PUBLICADO', 'AO_VIVO', 'FINALIZADO');
CREATE TYPE public."StatusIngresso" AS ENUM ('VALIDO', 'UTILIZADO', 'CANCELADO');
CREATE TYPE public."ResultadoCheckin" AS ENUM ('SUCESSO', 'JA_UTILIZADO', 'TOKEN_INVALIDO');

CREATE TABLE public.usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  perfil public."PerfilUsuario" NOT NULL DEFAULT 'PARTICIPANTE',
  criado_em TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE public.eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizador_id UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  titulo VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  descricao TEXT,
  categoria VARCHAR(100) NOT NULL,
  banner_url VARCHAR(500),
  capa_imagem BYTEA,
  local VARCHAR(255) NOT NULL,
  data_inicio TIMESTAMP(3) NOT NULL,
  data_fim TIMESTAMP(3) NOT NULL,
  status public."StatusEvento" NOT NULL DEFAULT 'RASCUNHO',
  criado_em TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE public.lotes_ingresso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE ON UPDATE CASCADE,
  nome VARCHAR(150) NOT NULL,
  preco DECIMAL(10, 2) NOT NULL,
  quantidade_total INTEGER NOT NULL,
  quantidade_vendida INTEGER NOT NULL DEFAULT 0,
  inicio_vendas TIMESTAMP(3) NOT NULL,
  fim_vendas TIMESTAMP(3) NOT NULL
);

CREATE TABLE public.inscricoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  lote_ingresso_id UUID NOT NULL REFERENCES public.lotes_ingresso(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  usuario_id UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  token_nfc VARCHAR(255) NOT NULL UNIQUE,
  status public."StatusIngresso" NOT NULL DEFAULT 'VALIDO',
  checkin_em TIMESTAMP(3),
  criado_em TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE public.itens_programacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE ON UPDATE CASCADE,
  titulo VARCHAR(255) NOT NULL,
  palestrante_ou_atracao VARCHAR(255),
  palco_ou_sala VARCHAR(150) NOT NULL,
  horario_inicio TIMESTAMP(3) NOT NULL,
  horario_fim TIMESTAMP(3) NOT NULL,
  capacidade INTEGER
);

CREATE TABLE public.agenda_favoritos (
  usuario_id UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE ON UPDATE CASCADE,
  item_programacao_id UUID NOT NULL REFERENCES public.itens_programacao(id) ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY (usuario_id, item_programacao_id)
);

CREATE TABLE public.registros_checkin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID REFERENCES public.eventos(id) ON DELETE SET NULL ON UPDATE CASCADE,
  inscricao_id UUID REFERENCES public.inscricoes(id) ON DELETE SET NULL ON UPDATE CASCADE,
  nome_ponto_acesso VARCHAR(150) NOT NULL,
  plataforma_dispositivo VARCHAR(50),
  resultado public."ResultadoCheckin" NOT NULL,
  lido_em TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX inscricoes_token_nfc_idx ON public.inscricoes(token_nfc);


INSERT INTO public.usuarios (id, nome, email, senha_hash, perfil)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Organizador LineUP',
  'organizador@lineup.com.br',
  '$2b$10$ExemploHashSenhaPadrao12345678901234567890123456',
  'ORGANIZADOR'
);

INSERT INTO public.eventos (
  organizador_id,
  titulo,
  slug,
  descricao,
  categoria,
  banner_url,
  local,
  data_inicio,
  data_fim,
  status
) VALUES
(
  '11111111-1111-1111-1111-111111111111',
  'Água Fria Fest 2027 - Lauana Prado',
  'agua-fria-fest-2027-lauana-prado',
  'Show confirmado de Lauana Prado no Água Fria Fest 2027, trazendo os grandes sucessos do sertanejo para a cidade de Água Fria, na Bahia.',
  'Sertanejo',
  NULL,
  'Água Fria - BA',
  '2027-01-15 21:00:00',
  '2027-01-16 04:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Festival Verão Morphine 2027',
  'festival-verao-morphine-2027',
  'Edição 2027 do Festival Verão Morphine reunindo grandes nomes do samba e pagode, incluindo Arlindinho, Rodriguinho e Turma do Pagode em uma celebração de verão.',
  'Pagode e Samba',
  NULL,
  'Arena Verão - A definir',
  '2027-01-23 16:00:00',
  '2027-01-24 02:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Turma do Pagode - Carnaval 2027',
  'turma-do-pagode-carnaval-2027',
  'Apresentação especial da Turma do Pagode na terça-feira de Carnaval 2027 no P12 Parador Internacional, com 10 horas de festa e muito pagode.',
  'Pagode e Samba',
  NULL,
  'P12 Parador Internacional - Florianópolis, SC',
  '2027-02-09 12:00:00',
  '2027-02-09 22:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Zeca, Alcione & Jorge Aragão - O Maior Encontro do Samba',
  'maior-encontro-do-samba-em-alto-mar-2027',
  'Cruzeiro temático a bordo do MSC Divina reunindo Zeca Pagodinho, Alcione e Jorge Aragão, além de convidados como Xande de Pilares, Belo, Seu Jorge, Péricles, Arlindinho, Turma do Pagode e Pretinho da Serrinha.',
  'Pagode e Samba',
  NULL,
  'Navio MSC Divina - Em Alto-Mar',
  '2027-01-11 14:00:00',
  '2027-01-14 18:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Buteco do Embaixador - Belo Horizonte 2027',
  'buteco-do-embaixador-belo-horizonte-2027',
  'Edição 2027 do Buteco do Embaixador em Belo Horizonte com Gusttavo Lima comandando horas de música sertaneja e grandes sucessos.',
  'Sertanejo',
  NULL,
  'Belo Horizonte - MG',
  '2027-04-10 18:00:00',
  '2027-04-11 04:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Réveillon 2027 - Maiara & Maraisa',
  'reveillon-2027-maiara-e-maraisa-rio-branco',
  'Festa de Réveillon em Rio Branco com show confirmado da dupla sertaneja Maiara & Maraisa para celebrar a virada do ano.',
  'Sertanejo',
  NULL,
  'Rio Branco - AC',
  '2026-12-31 21:00:00',
  '2027-01-01 05:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Ilhéus Privilege - Henrique & Juliano',
  'ilheus-privilege-henrique-e-juliano-2027',
  'Show da dupla Henrique & Juliano no evento Ilhéus Privilege, na Avenida Soares Lopes, trazendo os maiores sucessos da carreira.',
  'Sertanejo',
  NULL,
  'Avenida Soares Lopes - Ilhéus, BA',
  '2027-01-09 21:00:00',
  '2027-01-10 04:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Expo Artur 2027 - Zé Felipe',
  'expo-artur-2027-ze-felipe',
  'Zé Felipe confirmado como atração principal da Expo Artur 2027 em Artur Nogueira, misturando sertanejo e hits pop.',
  'Sertanejo',
  NULL,
  'Artur Nogueira - SP',
  '2027-10-15 20:00:00',
  '2027-10-16 03:00:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Ana Castela - Praia Mavsa 2027',
  'ana-castela-praia-mavsa-2027',
  'Apresentação ao vivo de Ana Castela no cenário paradisíaco da Praia Mavsa, em Cesário Lange, com repertório repleto de sucessos do agronejo.',
  'Sertanejo',
  NULL,
  'Praia Mavsa - Cesário Lange, SP',
  '2027-01-09 16:00:00',
  '2027-01-09 23:59:00',
  'PUBLICADO'
),
(
  '11111111-1111-1111-1111-111111111111',
  'Sandy & Junior - São Paulo 2027',
  'sandy-e-junior-sao-paulo-2027',
  'Encontro especial da dupla Sandy & Junior em São Paulo na temporada 2027, revisitando os maiores clássicos do pop brasileiro.',
  'Pop',
  NULL,
  'São Paulo - SP',
  '2027-08-21 20:00:00',
  '2027-08-21 23:30:00',
  'PUBLICADO'
);
COMMIT;
