import { gerarCapaDoPdf } from '../lib/pdfCapaGenerator';
import { supabase } from '../lib/supabaseClient';
import type {
  AtualizarEdicaoInput,
  CriarEdicaoInput,
  Edicao,
} from '../types/edicao';

export const BUCKET_EDICOES = 'edicoes-pdf';

function assertSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.',
    );
  }
  return supabase;
}

function sanitizarNomeArquivo(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .toLowerCase();
}

async function uploadArquivo(
  pasta: 'pdfs' | 'capas',
  arquivo: File,
): Promise<{ url: string; path: string }> {
  const client = assertSupabase();
  const sufixoUnico = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const nomeLimpo = sanitizarNomeArquivo(arquivo.name);
  const caminho = `${pasta}/${sufixoUnico}-${nomeLimpo}`;

  const { error: uploadError } = await client.storage
    .from(BUCKET_EDICOES)
    .upload(caminho, arquivo, {
      cacheControl: '0',
      upsert: false,
      contentType: arquivo.type || undefined,
    });

  if (uploadError) {
    throw new Error(`Erro ao enviar arquivo (${pasta}): ${uploadError.message}`);
  }

  const { data } = client.storage.from(BUCKET_EDICOES).getPublicUrl(caminho);

  return {
    url: data.publicUrl,
    path: caminho,
  };
}

export async function listarEdicoes(): Promise<Edicao[]> {
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('edicoes')
    .select('*')
    .order('ordem_exibicao', { ascending: true, nullsFirst: false })
    .order('data_publicacao', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Erro ao carregar edições: ${error.message}`);
  }

  return (data ?? []) as Edicao[];
}

export interface EventoRealtimeEdicao {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  newRecord: Edicao | null;
  oldId: string | null;
}

export function assinarEdicoesRealtime(
  aoMudar: (evento: EventoRealtimeEdicao) => void,
): () => void {
  if (!supabase) {
    return () => {};
  }

  const channel = supabase
    .channel('edicoes-portal-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'edicoes',
      },
      (payload) => {
        if (payload.eventType === 'INSERT') {
          aoMudar({
            eventType: 'INSERT',
            newRecord: payload.new as Edicao,
            oldId: null,
          });
        } else if (payload.eventType === 'UPDATE') {
          aoMudar({
            eventType: 'UPDATE',
            newRecord: payload.new as Edicao,
            oldId: (payload.old as { id?: string })?.id ?? null,
          });
        } else if (payload.eventType === 'DELETE') {
          aoMudar({
            eventType: 'DELETE',
            newRecord: null,
            oldId: (payload.old as { id?: string })?.id ?? null,
          });
        }
      },
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export async function criarEdicao(
  dados: CriarEdicaoInput,
  pdfFile: File,
  capaFile?: File | null,
): Promise<Edicao> {
  const client = assertSupabase();

  const pdfUpload = await uploadArquivo('pdfs', pdfFile);
  let capaUpload: { url: string; path: string } | null = null;

  try {
    let arquivoCapa = capaFile ?? null;
    if (!arquivoCapa) {
      try {
        arquivoCapa = await gerarCapaDoPdf(pdfFile);
      } catch {
        // Segue sem capa caso o navegador não consiga renderizar o PDF
      }
    }

    if (arquivoCapa) {
      capaUpload = await uploadArquivo('capas', arquivoCapa);
    }

    const { data, error } = await client
      .from('edicoes')
      .insert({
        titulo: dados.titulo.trim(),
        numero_edicao: dados.numero_edicao.trim(),
        data_publicacao: dados.data_publicacao,
        descricao: dados.descricao?.trim() || null,
        ordem_exibicao: dados.ordem_exibicao ?? null,
        pdf_url: pdfUpload.url,
        pdf_path: pdfUpload.path,
        capa_url: capaUpload?.url ?? null,
        capa_path: capaUpload?.path ?? null,
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Erro ao salvar edição no banco: ${error.message}`);
    }

    return data as Edicao;
  } catch (err) {
    // Rollback dos arquivos no storage caso o insert no banco falhe
    const caminhosParaRemover = [pdfUpload.path];
    if (capaUpload?.path) {
      caminhosParaRemover.push(capaUpload.path);
    }
    await client.storage.from(BUCKET_EDICOES).remove(caminhosParaRemover);
    throw err;
  }
}

export async function atualizarEdicao(
  id: string,
  dados: AtualizarEdicaoInput,
): Promise<Edicao> {
  const client = assertSupabase();

  const { data, error } = await client
    .from('edicoes')
    .update({
      titulo: dados.titulo.trim(),
      numero_edicao: dados.numero_edicao.trim(),
      data_publicacao: dados.data_publicacao,
      descricao: dados.descricao?.trim() || null,
      ordem_exibicao:
        dados.ordem_exibicao !== undefined ? dados.ordem_exibicao : undefined,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Erro ao atualizar edição: ${error.message}`);
  }

  return data as Edicao;
}

export async function excluirEdicao(edicao: Edicao): Promise<void> {
  const client = assertSupabase();

  const { error } = await client.from('edicoes').delete().eq('id', edicao.id);

  if (error) {
    throw new Error(`Erro ao excluir edição: ${error.message}`);
  }

  const arquivos = [edicao.pdf_path];
  if (edicao.capa_path) {
    arquivos.push(edicao.capa_path);
  }

  await client.storage.from(BUCKET_EDICOES).remove(arquivos);
}

export async function salvarOrdemEdicoes(
  itens: Array<{ id: string; ordem_exibicao: number }>,
): Promise<void> {
  const client = assertSupabase();

  await Promise.all(
    itens.map(async ({ id, ordem_exibicao }) => {
      const { error } = await client
        .from('edicoes')
        .update({ ordem_exibicao })
        .eq('id', id);

      if (error) {
        throw new Error(`Erro ao salvar ordem das edições: ${error.message}`);
      }
    }),
  );
}

export async function gerarESalvarCapaEdicao(edicao: Edicao): Promise<Edicao> {
  const client = assertSupabase();
  const capaGerada = await gerarCapaDoPdf(edicao.pdf_url);
  const capaUpload = await uploadArquivo('capas', capaGerada);

  const { data, error } = await client
    .from('edicoes')
    .update({
      capa_url: capaUpload.url,
      capa_path: capaUpload.path,
    })
    .eq('id', edicao.id)
    .select('*')
    .single();

  if (error) {
    await client.storage.from(BUCKET_EDICOES).remove([capaUpload.path]);
    throw new Error(`Erro ao salvar capa da edição: ${error.message}`);
  }

  return data as Edicao;
}
