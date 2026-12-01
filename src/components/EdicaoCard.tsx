import { Calendar, Check, Download, Eye, Share2 } from 'lucide-react';
import { useState } from 'react';
import {
  baixarArquivoPdf,
  compartilharEdicao,
  formatarDataBR,
} from '../lib/formatters';
import type { Edicao } from '../types/edicao';
import { PdfCapaPreview } from './PdfCapaPreview';

interface EdicaoCardProps {
  edicao: Edicao;
  onLer: (edicao: Edicao) => void;
  maisRecente?: boolean;
}

export function EdicaoCard({
  edicao,
  onLer,
  maisRecente = false,
}: EdicaoCardProps) {
  const [copiado, setCopiado] = useState(false);

  const handleBaixar = () => {
    void baixarArquivoPdf(
      edicao.pdf_url,
      `JC-Edicao-${edicao.numero_edicao}-${edicao.data_publicacao}.pdf`,
    );
  };

  const handleCompartilhar = async () => {
    const resultado = await compartilharEdicao(edicao);
    if (resultado === 'copied') {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:border-[#0f2942]/40 hover:shadow-md">
      {/* Capa / Pré-visualização da 1ª página do PDF */}
      <button
        type="button"
        onClick={() => onLer(edicao)}
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden border-b border-stone-200 bg-stone-100 text-left focus:outline-none"
        aria-label={`Abrir edição ${edicao.numero_edicao}`}
      >
        {edicao.capa_url ? (
          <img
            src={edicao.capa_url}
            alt={`Capa da ${edicao.titulo}`}
            className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <PdfCapaPreview
            pdfUrl={edicao.pdf_url}
            titulo={edicao.titulo}
            numeroEdicao={edicao.numero_edicao}
            dataPublicacao={edicao.data_publicacao}
          />
        )}

        {maisRecente && (
          <span className="absolute top-3 left-3 rounded bg-red-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
            Edição Atual
          </span>
        )}

        <div className="absolute inset-0 flex items-center justify-center bg-stone-950/0 transition group-hover:bg-stone-950/20">
          <span className="inline-flex translate-y-2 items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-stone-900 opacity-0 shadow-sm transition group-hover:translate-y-0 group-hover:opacity-100">
            <Eye className="h-3.5 w-3.5 text-[#0f2942]" />
            Abrir edição
          </span>
        </div>
      </button>

      {/* Informações e ações */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-stone-500">
            <span className="font-semibold text-[#0f2942]">
              Edição {edicao.numero_edicao}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-stone-400" />
              {formatarDataBR(edicao.data_publicacao)}
            </span>
          </div>

          <h3 className="line-clamp-2 font-serif text-lg font-bold leading-snug text-stone-900">
            {edicao.titulo}
          </h3>

          {edicao.descricao && (
            <p className="mt-1 line-clamp-2 text-xs text-stone-600">
              {edicao.descricao}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-1.5 border-t border-stone-100 pt-3">
          <button
            type="button"
            onClick={() => onLer(edicao)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0f2942] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#163a5c]"
          >
            <Eye className="h-3.5 w-3.5" />
            Ler na tela
          </button>
          <button
            type="button"
            onClick={handleBaixar}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            title="Baixar PDF"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Baixar</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCompartilhar()}
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white p-2 text-stone-700 transition hover:bg-stone-50"
            title="Compartilhar edição"
            aria-label="Compartilhar edição"
          >
            {copiado ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
