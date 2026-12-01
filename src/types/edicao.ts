export interface Edicao {
  id: string;
  titulo: string;
  numero_edicao: string;
  data_publicacao: string;
  descricao: string | null;
  pdf_url: string;
  pdf_path: string;
  capa_url: string | null;
  capa_path: string | null;
  ordem_exibicao: number | null;
  created_at: string;
}

export interface CriarEdicaoInput {
  titulo: string;
  numero_edicao: string;
  data_publicacao: string;
  descricao?: string;
  ordem_exibicao?: number | null;
}

export interface AtualizarEdicaoInput {
  titulo: string;
  numero_edicao: string;
  data_publicacao: string;
  descricao?: string | null;
  ordem_exibicao?: number | null;
}
