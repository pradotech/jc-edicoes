import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { observarAuth, obterSessao } from '../services/authService';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;

    void obterSessao().then((sessaoAtual) => {
      if (ativo) {
        setSession(sessaoAtual);
        setCarregando(false);
      }
    });

    const cancelar = observarAuth((novaSessao) => {
      if (ativo) {
        setSession(novaSessao);
        setCarregando(false);
      }
    });

    return () => {
      ativo = false;
      cancelar();
    };
  }, []);

  return {
    session,
    carregando,
    autenticado: Boolean(session),
  };
}
