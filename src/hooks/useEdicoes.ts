import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { assinarEdicoesRealtime, listarEdicoes } from '../services/edicoesService';
import type { Edicao } from '../types/edicao';

function extrairNumeroEdicao(valor: string): number {
  const digitos = valor.replace(/\D/g, '');
  if (!digitos) return -1;
  const num = Number.parseInt(digitos, 10);
  return Number.isNaN(num) ? -1 : num;
}

function ordenarEdicoes(lista: Edicao[]): Edicao[] {
  return [...lista].sort((a, b) => {
    const numA = extrairNumeroEdicao(a.numero_edicao);
    const numB = extrairNumeroEdicao(b.numero_edicao);
    if (numA !== numB) {
      return numB - numA;
    }

    const porData = b.data_publicacao.localeCompare(a.data_publicacao);
    if (porData !== 0) return porData;
    return b.created_at.localeCompare(a.created_at);
  });
}

export function useEdicoes() {
  const [edicoes, setEdicoes] = useState<Edicao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [novaEdicaoAviso, setNovaEdicaoAviso] = useState<Edicao | null>(null);

  const carregar = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setEdicoes([]);
      setCarregando(false);
      return;
    }

    try {
      setErro(null);
      const dados = await listarEdicoes();
      setEdicoes(ordenarEdicoes(dados));
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar edições.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();

    if (!isSupabaseConfigured) return;

    const cancelarAssinatura = assinarEdicoesRealtime((evento) => {
      if (evento.eventType === 'INSERT' && evento.newRecord) {
        const nova = evento.newRecord;
        setEdicoes((atual) => {
          const semDuplicata = atual.filter((item) => item.id !== nova.id);
          return ordenarEdicoes([nova, ...semDuplicata]);
        });
        setNovaEdicaoAviso(nova);
      } else if (evento.eventType === 'UPDATE' && evento.newRecord) {
        const atualizada = evento.newRecord;
        setEdicoes((atual) =>
          ordenarEdicoes(
            atual.map((item) => (item.id === atualizada.id ? atualizada : item)),
          ),
        );
      } else if (evento.eventType === 'DELETE' && evento.oldId) {
        setEdicoes((atual) => atual.filter((item) => item.id !== evento.oldId));
      }
    });

    const handleRetornoAba = () => {
      if (document.visibilityState === 'visible') {
        void carregar();
      }
    };

    document.addEventListener('visibilitychange', handleRetornoAba);
    window.addEventListener('focus', handleRetornoAba);

    return () => {
      cancelarAssinatura();
      document.removeEventListener('visibilitychange', handleRetornoAba);
      window.removeEventListener('focus', handleRetornoAba);
    };
  }, [carregar]);

  const dispensarAviso = useCallback(() => {
    setNovaEdicaoAviso(null);
  }, []);

  return {
    edicoes,
    carregando,
    erro,
    novaEdicaoAviso,
    dispensarAviso,
    recarregar: carregar,
  };
}
