import { FileText } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { useEffect, useState } from 'react';
import { formatarDataBR } from '../lib/formatters';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfCapaPreviewProps {
  pdfUrl: string;
  titulo: string;
  numeroEdicao: string;
  dataPublicacao: string;
}

export function PdfCapaPreview({
  pdfUrl,
  titulo,
  numeroEdicao,
  dataPublicacao,
}: PdfCapaPreviewProps) {
  const [imagemUrl, setImagemUrl] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let cancelado = false;
    setCarregando(true);
    setErro(false);
    setImagemUrl(null);

    async function renderizarPrimeiraPagina() {
      try {
        const loadingTask = pdfjsLib.getDocument({
          url: pdfUrl,
          disableAutoFetch: true,
          disableStream: true,
        });
        const pdf = await loadingTask.promise;
        if (cancelado) return;

        const page = await pdf.getPage(1);
        if (cancelado) return;

        const viewportBase = page.getViewport({ scale: 1 });
        const larguraAlvo = 600;
        const escala = larguraAlvo / viewportBase.width;
        const viewport = page.getViewport({ scale: escala });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) {
          throw new Error('Contexto 2D indisponível');
        }

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        await page.render({
          canvasContext: context,
          viewport,
          canvas,
        }).promise;

        if (!cancelado) {
          setImagemUrl(canvas.toDataURL('image/jpeg', 0.85));
          setCarregando(false);
        }

        await loadingTask.destroy();
      } catch {
        if (!cancelado) {
          setErro(true);
          setCarregando(false);
        }
      }
    }

    void renderizarPrimeiraPagina();

    return () => {
      cancelado = true;
    };
  }, [pdfUrl]);

  if (imagemUrl) {
    return (
      <img
        src={imagemUrl}
        alt={`Pré-visualização da ${titulo}`}
        className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
      />
    );
  }

  if (carregando) {
    return (
      <div className="flex h-full w-full animate-pulse flex-col items-center justify-center bg-neutral-100 p-4 text-center">
        <FileText className="mb-2 h-8 w-8 text-neutral-300" />
        <span className="text-xs font-medium text-neutral-400">
          Gerando pré-visualização...
        </span>
      </div>
    );
  }

  if (erro) {
    return (
      <div className="flex h-full w-full flex-col justify-between border-b border-neutral-200 bg-gradient-to-b from-neutral-50 to-neutral-100 p-5">
        <div className="border-b-2 border-[#0f2942] pb-2">
          <span className="block font-serif text-lg font-bold text-[#0f2942]">
            JORNAL DA CIDADE
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            Edição {numeroEdicao}
          </span>
        </div>

        <div className="my-auto flex flex-col items-center text-center text-neutral-400">
          <FileText className="mb-2 h-10 w-10 stroke-[1.5]" />
          <span className="text-xs font-medium text-neutral-500">
            Clique para ler em tela cheia
          </span>
        </div>

        <div className="border-t border-neutral-200 pt-2 text-[11px] font-medium text-neutral-500">
          {formatarDataBR(dataPublicacao)}
        </div>
      </div>
    );
  }

  return null;
}
