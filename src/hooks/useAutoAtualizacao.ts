import { useEffect } from 'react';

const INTERVALO_CHECAGEM_MS = 60_000;

/**
 * Verifica periodicamente se há uma nova versão do site publicada no servidor (version.json).
 * Quando uma nova versão é detectada, recarrega automaticamente sem exigir Ctrl+F5 do leitor.
 */
export function useAutoAtualizacao() {
  useEffect(() => {
    if (import.meta.env.DEV) return;

    let verificando = false;

    async function checarVersao() {
      if (verificando) return;
      verificando = true;
      try {
        const resp = await fetch(`/version.json?t=${Date.now()}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache',
            Pragma: 'no-cache',
          },
        });
        if (!resp.ok) return;
        const data = (await resp.json()) as { version?: string };
        if (data.version && data.version !== __APP_VERSION__) {
          window.location.reload();
        }
      } catch {
        // Ignora falhas temporárias de rede
      } finally {
        verificando = false;
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checarVersao();
      }
    };

    const timer = window.setInterval(() => {
      void checarVersao();
    }, INTERVALO_CHECAGEM_MS);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, []);
}
