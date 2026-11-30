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

COMMIT;
