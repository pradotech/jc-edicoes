import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  baixarArquivoPdf,
  compartilharEdicao,
  formatarDataBR,
} from '../lib/formatters';
import type { Edicao } from '../types/edicao';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfViewerModalProps {
  edicao: Edicao | null;
  onClose: () => void;
}

export function PdfViewerModal({ edicao, onClose }: PdfViewerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerAreaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [carregandoPdf, setCarregandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState(false);
  const [larguraContainer, setLarguraContainer] = useState(0);

  const [emTelaCheia, setEmTelaCheia] = useState(false);
  const [linkCopiado, setLinkCopiado] = useState(false);

  // Carrega o documento PDF quando uma edição é aberta
  useEffect(() => {
    if (!edicao) {
      setPdfDoc(null);
      setTotalPaginas(0);
      setPaginaAtual(1);
      setZoom(1);
      setErroPdf(false);
      return;
    }

    let cancelado = false;
    setCarregandoPdf(true);
    setErroPdf(false);
    setPaginaAtual(1);
    setZoom(1);

    const loadingTask = pdfjsLib.getDocument({ url: edicao.pdf_url });

    loadingTask.promise
      .then((doc) => {
        if (cancelado) {
          void loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setTotalPaginas(doc.numPages);
        setCarregandoPdf(false);
      })
      .catch(() => {
        if (!cancelado) {
          setErroPdf(true);
          setCarregandoPdf(false);
        }
      });

    return () => {
      cancelado = true;
      void loadingTask.destroy();
    };
  }, [edicao]);

  // Renderiza a página atual no canvas com alta nitidez
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !viewerAreaRef.current) return;

    let cancelado = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    async function renderizarPagina() {
      if (!pdfDoc || !canvasRef.current || !viewerAreaRef.current) return;

      try {
        const page = await pdfDoc.getPage(paginaAtual);
        if (cancelado) return;

        const area = viewerAreaRef.current;
        const paddingHorizontal = window.innerWidth < 640 ? 16 : 120;
        const larguraDisponivel = Math.max(
          280,
          Math.min(area.clientWidth - paddingHorizontal, 1150),
        );

        const viewportBase = page.getViewport({ scale: 1 });
        // Ajusta à largura para leitura confortável (com rolagem vertical da página)
        const escalaAjuste = Math.min(larguraDisponivel / viewportBase.width, 2.5);
        const escalaFinal = Math.max(0.4, escalaAjuste * zoom);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: escalaFinal * dpr });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        renderTask = page.render({
          canvasContext: context,
          viewport,
          canvas,
        });

        await renderTask.promise;
        if (!cancelado) {
          area.scrollTo({ top: 0 });
        }
      } catch {
        // Ignora cancelamento de renderização ao trocar rápido de página/zoom
      }
    }

    void renderizarPagina();

    return () => {
      cancelado = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, paginaAtual, zoom, larguraContainer]);

  const irParaAnterior = useCallback(() => {
    setPaginaAtual((p) => Math.max(1, p - 1));
  }, []);

  const irParaProxima = useCallback(() => {
    setPaginaAtual((p) => Math.min(totalPaginas, p + 1));
  }, [totalPaginas]);

  // Atalhos de teclado e trava de scroll do fundo
  useEffect(() => {
    if (!edicao) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        irParaAnterior();
      } else if (e.key === 'ArrowRight') {
        irParaProxima();
      }
    };

    const handleFullscreenChange = () => {
      setEmTelaCheia(Boolean(document.fullscreenElement));
      setLarguraContainer(viewerAreaRef.current?.clientWidth ?? window.innerWidth);
    };

    const handleResize = () => {
      setLarguraContainer(viewerAreaRef.current?.clientWidth ?? window.innerWidth);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.body.style.overflow = '';
    };
  }, [edicao, onClose, irParaAnterior, irParaProxima]);

  if (!edicao) return null;

  const handleBaixar = () => {
    void baixarArquivoPdf(
      edicao.pdf_url,
      `JC-Edicao-${edicao.numero_edicao}-${edicao.data_publicacao}.pdf`,
    );
  };

  const handleCompartilhar = async () => {
    const resultado = await compartilharEdicao(edicao);
    if (resultado === 'copied') {
      setLinkCopiado(true);
      setTimeout(() => setLinkCopiado(false), 2500);
    }
  };

  const handleAlternarTelaCheia = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignora se bloqueado pelo navegador
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex h-screen w-screen flex-col bg-neutral-950"
      role="dialog"
      aria-modal="true"
      aria-label={`Leitura da edição ${edicao.numero_edicao}`}
    >
      {/* Barra superior do leitor em tela toda */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-900 px-3 py-2.5 text-white sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span className="font-semibold text-neutral-200">
              Edição {edicao.numero_edicao}
            </span>
            <span>•</span>
            <span>{formatarDataBR(edicao.data_publicacao)}</span>
          </div>
          <h2 className="truncate font-serif text-sm font-bold sm:text-base">
            {edicao.titulo}
          </h2>
        </div>

        {/* Controles de página e zoom */}
        {totalPaginas > 0 && (
          <div className="flex items-center gap-1 rounded-md border border-neutral-800 bg-neutral-950/70 px-1.5 py-1">
            <button
              type="button"
              onClick={irParaAnterior}
              disabled={paginaAtual <= 1}
              className="rounded p-1 text-neutral-300 transition hover:bg-neutral-800 disabled:opacity-30"
              title="Página anterior"
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-medium text-neutral-200 tabular-nums">
              {paginaAtual} / {totalPaginas}
            </span>
            <button
              type="button"
              onClick={irParaProxima}
              disabled={paginaAtual >= totalPaginas}
              className="rounded p-1 text-neutral-300 transition hover:bg-neutral-800 disabled:opacity-30"
              title="Próxima página"
              aria-label="Próxima página"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="mx-1 hidden h-4 w-px bg-neutral-800 sm:block" />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(1))))}
              className="hidden rounded p-1 text-neutral-300 transition hover:bg-neutral-800 sm:inline-flex"
              title="Diminuir zoom"
              aria-label="Diminuir zoom"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="hidden min-w-[44px] text-center text-xs text-neutral-300 tabular-nums sm:inline-block">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(1))))}
              className="hidden rounded p-1 text-neutral-300 transition hover:bg-neutral-800 sm:inline-flex"
              title="Aumentar zoom"
              aria-label="Aumentar zoom"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Ações: Compartilhar, Baixar, Tela cheia, Fechar */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => void handleCompartilhar()}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-700 bg-neutral-800 px-2.5 py-2 text-xs font-medium text-neutral-200 transition hover:bg-neutral-700 sm:px-3"
            title="Compartilhar edição"
          >
            {linkCopiado ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copiado!</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Compartilhar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBaixar}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f2942] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#194166]"
            title="Baixar PDF"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Baixar</span>
          </button>

          <button
            type="button"
            onClick={() => void handleAlternarTelaCheia()}
            className="hidden items-center justify-center rounded-md border border-neutral-700 bg-neutral-800 p-2 text-neutral-300 transition hover:bg-neutral-700 hover:text-white sm:inline-flex"
            title={emTelaCheia ? 'Sair da tela cheia' : 'Expandir para tela cheia'}
            aria-label={emTelaCheia ? 'Sair da tela cheia' : 'Expandir para tela cheia'}
          >
            {emTelaCheia ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-md border border-neutral-700 bg-neutral-800 p-2 text-neutral-300 transition hover:bg-neutral-700 hover:text-white"
            aria-label="Fechar leitor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Área central de leitura do jornal */}
      <div
        ref={viewerAreaRef}
        className="relative flex min-h-0 flex-1 items-start justify-center overflow-auto bg-neutral-900 p-3 sm:p-6"
      >
        {carregandoPdf ? (
          <div className="my-auto flex flex-col items-center gap-3 text-neutral-300">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm">Carregando edição...</span>
          </div>
        ) : erroPdf ? (
          <iframe
            src={`${edicao.pdf_url}#toolbar=1&navpanes=0`}
            title={`PDF - ${edicao.titulo}`}
            className="h-full w-full rounded border-0 bg-white"
          />
        ) : (
          <canvas
            ref={canvasRef}
            className="mx-auto rounded bg-white shadow-2xl"
          />
        )}

        {/* Setas laterais flutuantes para folhear no desktop */}
        {totalPaginas > 1 && !carregandoPdf && !erroPdf && (
          <>
            <button
              type="button"
              onClick={irParaAnterior}
              disabled={paginaAtual <= 1}
              className="fixed top-1/2 left-4 hidden -translate-y-1/2 rounded-full border border-neutral-700 bg-neutral-900/80 p-2.5 text-white shadow-lg backdrop-blur-sm transition hover:bg-neutral-800 disabled:opacity-20 md:flex"
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={irParaProxima}
              disabled={paginaAtual >= totalPaginas}
              className="fixed top-1/2 right-4 hidden -translate-y-1/2 rounded-full border border-neutral-700 bg-neutral-900/80 p-2.5 text-white shadow-lg backdrop-blur-sm transition hover:bg-neutral-800 disabled:opacity-20 md:flex"
              aria-label="Próxima página"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
