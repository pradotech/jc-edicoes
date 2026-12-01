-- =============================================================================
-- Schema do Portal de Edições — JC (Jornal da Cidade)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- =============================================================================

-- 1. Tabela de edições
CREATE TABLE IF NOT EXISTS public.edicoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  numero_edicao TEXT NOT NULL,
  data_publicacao DATE NOT NULL,
  descricao TEXT,
  pdf_url TEXT NOT NULL,
  pdf_path TEXT NOT NULL,
  capa_url TEXT,
  capa_path TEXT,
  ordem_exibicao INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Caso a tabela já exista no seu projeto, execute também:
-- ALTER TABLE public.edicoes ADD COLUMN IF NOT EXISTS ordem_exibicao INTEGER;

-- Índice para ordenação rápida por ordem manual e data
CREATE INDEX IF NOT EXISTS idx_edicoes_data_publicacao
  ON public.edicoes (ordem_exibicao ASC NULLS LAST, data_publicacao DESC, created_at DESC);

-- 2. Segurança em nível de linha (RLS)
ALTER TABLE public.edicoes ENABLE ROW LEVEL SECURITY;

-- Qualquer leitor pode visualizar as edições publicadas
CREATE POLICY "Leitura pública das edições"
  ON public.edicoes
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Apenas administradores autenticados podem criar, editar e excluir
CREATE POLICY "Admin pode inserir edições"
  ON public.edicoes
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admin pode atualizar edições"
  ON public.edicoes
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admin pode excluir edições"
  ON public.edicoes
  FOR DELETE
  TO authenticated
  USING (true);

-- 3. Habilitar Realtime na tabela edicoes
-- Necessário para o leitor receber novas edições automaticamente sem dar refresh
ALTER PUBLICATION supabase_realtime ADD TABLE public.edicoes;

-- 4. Bucket de Storage para PDFs e capas
INSERT INTO storage.buckets (id, name, public)
VALUES ('edicoes-pdf', 'edicoes-pdf', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage
CREATE POLICY "Acesso público aos arquivos das edições"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'edicoes-pdf');

CREATE POLICY "Admin pode enviar arquivos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'edicoes-pdf');

CREATE POLICY "Admin pode excluir arquivos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'edicoes-pdf');
