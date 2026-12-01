import { useState } from 'react';

interface LogoJCProps {
  className?: string;
}

/**
 * Exibe a imagem oficial em /logo-jc.png caso o arquivo seja adicionado em public/.
 * Caso contrário, renderiza a marca editorial JC — Jornal da Cidade em SVG/tipografia.
 */
export function LogoJC({ className = '' }: LogoJCProps) {
  const [imagemDisponivel, setImagemDisponivel] = useState(true);

  if (imagemDisponivel) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <img
          src="/logo-jc.png"
          alt="JC - Jornal da Cidade"
          className="h-10 w-auto object-contain"
          onError={() => setImagemDisponivel(false)}
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded bg-[#0f2942] text-white shadow-xs">
        <span className="font-serif text-xl font-bold tracking-tight">JC</span>
      </div>
      <div className="leading-tight">
        <span className="block font-serif text-xl font-bold tracking-tight text-neutral-900">
          Jornal da Cidade
        </span>
        <span className="block text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-500">
          Acervo Digital
        </span>
      </div>
    </div>
  );
}
