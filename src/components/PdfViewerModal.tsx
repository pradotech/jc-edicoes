import {
  Check,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { useEffect, useRef, useState } from 'react';
import {
  baixarArquivoPdf,
  compartilharEdicao,
  formatarDataBR,
} from '../lib/formatters';
import type { Edicao } from '../types/edicao';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PaginaPdfProps {
  pdfDoc: PDFDocumentProxy;
  numeroPagina: number;
  zoom: number;
  larguraContainer: number;
  onVisivel: (pagina: number) => void;
}

function PaginaPdf({
  pdfDoc,
  numeroPagina,
  zoom,
  larguraContainer,
  onVisivel,
}: PaginaPdfProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [deveRenderizar, setDeveRenderizar] = useState(numeroPagina <= 2);
  const [carregandoPagina, setCarregandoPagina] = useState(true);

  // Lazy rendering: renderiza quando a página entra ou se aproxima da área visível
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDeveRenderizar(true);
      return;
    }

    const observerRender = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setDeveRenderizar(true);
        }
      },
      { rootMargin: '800px 0px' },
    );

    const observerAtiva = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onVisivel(numeroPagina);
        }
      },
      { threshold: 0.45 },
    );

    observerRender.observe(el);
    observerAtiva.observe(el);

    return () => {
      observerRender.disconnect();
      observerAtiva.disconnect();
    };
  }, [numeroPagina, onVisivel]);

  useEffect(() => {
    if (!deveRenderizar || !canvasRef.current) return;

    let cancelado = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    async function renderizar() {
      if (!canvasRef.current) return;

      try {
        const page = await pdfDoc.getPage(numeroPagina);
        if (cancelado) return;

        const baseWidth = larguraContainer > 0 ? larguraContainer : window.innerWidth;
        const paddingHorizontal = window.innerWidth < 640 ? 16 : 64;
        const larguraDisponivel = Math.max(
          280,
          Math.min(baseWidth - paddingHorizontal, 1100),
        );

        const viewportBase = page.getViewport({ scale: 1 });
        const escalaAjuste = Math.min(larguraDisponivel / viewportBase.width, 2.5);
        const escalaVisual = Math.max(0.4, escalaAjuste * zoom);

        // No celular, garante alta resolução interna (~1400px+) para manter nitidez no pinch-zoom
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const escalaMinimaMobile =
          window.innerWidth < 768 ? 1400 / viewportBase.width : 0;
        const escalaRender = Math.min(
          Math.max(escalaVisual * dpr, escalaMinimaMobile),
          3.5,
        );

        const viewportVisual = page.getViewport({ scale: escalaVisual });
        const viewport = page.getViewport({ scale: escalaRender });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewportVisual.width)}px`;
        canvas.style.height = `${Math.floor(viewportVisual.height)}px`;

        renderTask = page.render({
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
        if (!cancelado) {
          setCarregandoPagina(false);
        }
      } catch {
        // Ignora cancelamento ao alterar zoom rapidamente
      }
    }

    void renderizar();

    return () => {
      cancelado = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, numeroPagina, zoom, larguraContainer, deveRenderizar]);

  return (
    <div
      ref={wrapperRef}
      className="relative flex min-h-[420px] items-center justify-center"
    >
      {carregandoPagina && (
        <div className="absolute inset-0 flex items-center justify-center rounded bg-neutral-800/60 text-xs text-neutral-300">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Página {numeroPagina}
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={`mx-auto block rounded bg-white shadow-2xl ${
          zoom <= 1 ? 'max-w-full !h-auto' : ''
        }`}
      />
    </div>
  );
}

interface PdfViewerModalProps {
  edicao: Edicao | null;
  onClose: () => void;
}

export function PdfViewerModal({ edicao, onClose }: PdfViewerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerAreaRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [paginaVisivel, setPaginaVisivel] = useState(1);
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
      setPaginaVisivel(1);
      setZoom(1);
      setErroPdf(false);
      return;
    }

    let cancelado = false;
    setCarregandoPdf(true);
    setErroPdf(false);
    setPaginaVisivel(1);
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
        setLarguraContainer(viewerAreaRef.current?.clientWidth ?? window.innerWidth);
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

  // Atalhos de teclado, resize e trava de scroll do fundo
  useEffect(() => {
    if (!edicao) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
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
  }, [edicao, onClose]);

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

        {/* Indicador de página e controles de zoom */}
        {totalPaginas > 0 && (
          <div className="flex items-center gap-1 rounded-md border border-neutral-800 bg-neutral-950/70 px-2 py-1">
            <span className="px-1.5 text-xs font-medium text-neutral-200 tabular-nums">
              Pág. {paginaVisivel} / {totalPaginas}
            </span>

            <div className="mx-1 h-4 w-px bg-neutral-800" />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(1))))}
              className="inline-flex rounded p-1 text-neutral-300 transition hover:bg-neutral-800"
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
              className="inline-flex rounded p-1 text-neutral-300 transition hover:bg-neutral-800"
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

      {/* Área central com todas as páginas em rolagem vertical contínua */}
      <div
        ref={viewerAreaRef}
        className="relative flex-1 overflow-auto bg-neutral-900 px-2 py-4 sm:px-6 sm:py-6"
      >
        {carregandoPdf ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-neutral-300">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm">Carregando edição...</span>
          </div>
        ) : erroPdf || !pdfDoc ? (
          <iframe
            src={`${edicao.pdf_url}#toolbar=1&navpanes=0`}
            title={`PDF - ${edicao.titulo}`}
            className="h-full w-full rounded border-0 bg-white"
          />
        ) : (
          <div className="mx-auto flex flex-col items-center gap-4 sm:gap-6">
            {Array.from({ length: totalPaginas }, (_, idx) => idx + 1).map(
              (numeroPagina) => (
                <PaginaPdf
                  key={numeroPagina}
                  pdfDoc={pdfDoc}
                  numeroPagina={numeroPagina}
                  zoom={zoom}
                  larguraContainer={larguraContainer}
                  onVisivel={setPaginaVisivel}
                />
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
