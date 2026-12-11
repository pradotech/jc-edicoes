import { Newspaper, Radio } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { LogoJC } from './LogoJC';

export function Header() {
  const { pathname } = useLocation();
  const estaNoAdmin = pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
        <Link to="/" className="min-w-0 focus:outline-none">
          <LogoJC />
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          {!estaNoAdmin && isSupabaseConfigured && (
            <div
              className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 sm:flex"
              title="Novas edições aparecem automaticamente sem precisar atualizar a página"
            >
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
              <span>Atualização ao vivo</span>
            </div>
          )}

          {estaNoAdmin && (
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              <Newspaper className="h-4 w-4" />
              <span>Ver Portal do Leitor</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
