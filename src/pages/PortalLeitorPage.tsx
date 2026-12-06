import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  LayoutGrid,
  List,
  Newspaper,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EdicaoCard } from '../components/EdicaoCard';
import { PdfCapaPreview } from '../components/PdfCapaPreview';
import { PdfViewerModal } from '../components/PdfViewerModal';
import { BarraExploracaoEditorial } from '../components/WidgetsAcervo';
import { useEdicoes } from '../hooks/useEdicoes';
import {
  baixarArquivoPdf,
  compartilharEdicao,
  formatarDataBR,
} from '../lib/formatters';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import type { Edicao } from '../types/edicao';

const MOSTRAR_EXPLORACAO_ACERVO = false;
const EDICOES_POR_PAGINA = 9;

export function PortalLeitorPage() {
  const { edicoes, carregando, erro, novaEdicaoAviso, dispensarAviso } = useEdicoes();
  const [searchParams, setSearchParams] = useSearchParams();

  const [busca, setBusca] = useState('');
  const [anoSelecionado, setAnoSelecionado] = useState<string>('todos');
  const [mesSelecionado, setMesSelecionado] = useState<string>('todos');
  const [ordenacao, setOrdenacao] = useState<'recentes' | 'antigas'>('recentes');
  const [modoVisualizacao, setModoVisualizacao] = useState<'grade' | 'lista'>('grade');
  const [paginaAtual, setPaginaAtual] = useState(1);

  const [edicaoAberta, setEdicaoAberta] = useState<Edicao | null>(null);
  const ultimoIdUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const idParam = searchParams.get('edicao');
    if (!idParam) {
      ultimoIdUrlRef.current = null;
      return;
    }

    if (idParam !== ultimoIdUrlRef.current && edicoes.length > 0) {
      const encontrada = edicoes.find((ed) => ed.id === idParam);
      if (encontrada) {
        ultimoIdUrlRef.current = idParam;
        setEdicaoAberta(encontrada);
      }
    }
  }, [searchParams, edicoes]);

  const abrirEdicao = (edicao: Edicao) => {
    ultimoIdUrlRef.current = edicao.id;
    setEdicaoAberta(edicao);
    setSearchParams({ edicao: edicao.id }, { replace: true });
  };

  const fecharEdicao = () => {
    setEdicaoAberta(null);
    if (searchParams.has('edicao')) {
      setSearchParams({}, { replace: true });
    }
  };

  const anosDisponiveis = useMemo(() => {
    const setAnos = new Set<string>();
    edicoes.forEach((ed) => {
      if (ed.data_publicacao) {
        setAnos.add(ed.data_publicacao.slice(0, 4));
      }
    });
    return Array.from(setAnos).sort((a, b) => b.localeCompare(a));
  }, [edicoes]);

  const mesesDisponiveisNoAno = useMemo(() => {
    if (anoSelecionado === 'todos') return [];
    const setMeses = new Set<number>();
    edicoes.forEach((ed) => {
      if (ed.data_publicacao.startsWith(anoSelecionado)) {
        const mesNum = Number(ed.data_publicacao.slice(5, 7));
        if (mesNum >= 1 && mesNum <= 12) {
          setMeses.add(mesNum);
        }
      }
    });
    return Array.from(setMeses).sort((a, b) => a - b);
  }, [edicoes, anoSelecionado]);

  const handleSelecionarAno = (ano: string) => {
    setAnoSelecionado(ano);
    setMesSelecionado('todos');
  };

  const edicoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtradas = edicoes.filter((ed) => {
      const anoEd = ed.data_publicacao.slice(0, 4);
      const mesEd = String(Number(ed.data_publicacao.slice(5, 7)));

      const bateAno = anoSelecionado === 'todos' || anoEd === anoSelecionado;
      const bateMes = mesSelecionado === 'todos' || mesEd === mesSelecionado;
      const bateBusca =
        !termo ||
        ed.titulo.toLowerCase().includes(termo) ||
        ed.numero_edicao.toLowerCase().includes(termo) ||
        (ed.descricao?.toLowerCase().includes(termo) ?? false);

      return bateAno && bateMes && bateBusca;
    });

    if (ordenacao === 'antigas') {
      return [...filtradas].reverse();
    }
    return filtradas;
  }, [edicoes, busca, anoSelecionado, mesSelecionado, ordenacao]);

  useEffect(() => {
    setPaginaAtual(1);
  }, [busca, anoSelecionado, mesSelecionado, ordenacao]);

  const totalPaginas = Math.max(
    1,
    Math.ceil(edicoesFiltradas.length / EDICOES_POR_PAGINA),
  );
  const paginaSegura = Math.min(paginaAtual, totalPaginas);
  const edicoesPaginadas = useMemo(() => {
    const inicio = (paginaSegura - 1) * EDICOES_POR_PAGINA;
    return edicoesFiltradas.slice(inicio, inicio + EDICOES_POR_PAGINA);
  }, [edicoesFiltradas, paginaSegura]);

  const irParaPagina = (pagina: number) => {
    setPaginaAtual(pagina);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {!isSupabaseConfigured && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Supabase ainda não conectado</p>
            <p className="mt-0.5 text-amber-800">
              Copie <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code>{' '}
              para <code className="rounded bg-amber-100 px-1 py-0.5">.env</code>, preencha{' '}
              <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> e execute
              o script <code className="rounded bg-amber-100 px-1 py-0.5">supabase/schema.sql</code>.
            </p>
          </div>
        </div>
      )}

      {novaEdicaoAviso && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>
              Nova edição publicada agora: <strong>{novaEdicaoAviso.titulo}</strong> (Ed.{' '}
              {novaEdicaoAviso.numero_edicao})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                abrirEdicao(novaEdicaoAviso);
                dispensarAviso();
              }}
              className="rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Ler agora
            </button>
            <button
              type="button"
              onClick={dispensarAviso}
              className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
              aria-label="Fechar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {erro && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Faixa editorial com abas: Ano/Mês, Dia em que nasceu, Máquina do tempo */}
      {MOSTRAR_EXPLORACAO_ACERVO && (
        <BarraExploracaoEditorial
          edicoes={edicoes}
          anosDisponiveis={anosDisponiveis}
          anoSelecionado={anoSelecionado}
          mesSelecionado={mesSelecionado}
          mesesDisponiveisNoAno={mesesDisponiveisNoAno}
          busca={busca}
          onBuscaChange={setBusca}
          onSelecionarAno={handleSelecionarAno}
          onSelecionarMes={setMesSelecionado}
          onAbrirEdicao={abrirEdicao}
        />
      )}

      {/* Cabeçalho da grade */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-stone-900">
            {anoSelecionado === 'todos'
              ? 'Edições Publicadas'
              : `Edições de ${anoSelecionado}`}
          </h1>
          <p className="text-xs text-stone-500">
            {edicoesFiltradas.length}{' '}
            {edicoesFiltradas.length === 1
              ? 'edição disponível'
              : 'edições disponíveis'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-700">
            <ArrowUpDown className="h-3.5 w-3.5 text-stone-400" />
            <select
              value={ordenacao}
              onChange={(e) =>
                setOrdenacao(e.target.value as 'recentes' | 'antigas')
              }
              className="bg-transparent font-medium focus:outline-none"
              aria-label="Ordenar edições"
            >
              <option value="recentes">Mais recentes</option>
              <option value="antigas">Mais antigas</option>
            </select>
          </div>

          <div className="inline-flex overflow-hidden rounded-lg border border-stone-300 bg-white">
            <button
              type="button"
              onClick={() => setModoVisualizacao('lista')}
              className={`p-2 transition ${
                modoVisualizacao === 'lista'
                  ? 'bg-[#0f2942] text-white'
                  : 'text-stone-600 hover:bg-stone-50'
              }`}
              title="Visualização em lista"
              aria-label="Visualização em lista"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setModoVisualizacao('grade')}
              className={`p-2 transition ${
                modoVisualizacao === 'grade'
                  ? 'bg-[#0f2942] text-white'
                  : 'text-stone-600 hover:bg-stone-50'
              }`}
              title="Visualização em grade"
              aria-label="Visualização em grade"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Grade de até 3 edições por linha ou Lista */}
      {carregando ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[460px] animate-pulse rounded-xl border border-stone-200 bg-white"
            />
          ))}
        </div>
      ) : edicoes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <Newspaper className="mb-3 h-12 w-12 text-stone-300" />
          <h2 className="font-serif text-xl font-bold text-stone-900">
            Nenhuma edição publicada ainda
          </h2>
          <p className="mt-1 max-w-md text-sm text-stone-600">
            Assim que o administrador publicar a primeira edição, ela aparecerá aqui
            automaticamente.
          </p>
        </div>
      ) : edicoesFiltradas.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600">
          Nenhuma edição encontrada para o filtro selecionado.
        </div>
      ) : modoVisualizacao === 'grade' ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {edicoesPaginadas.map((edicao) => (
            <EdicaoCard
              key={edicao.id}
              edicao={edicao}
              onLer={abrirEdicao}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {edicoesPaginadas.map((edicao) => (
            <article
              key={edicao.id}
              className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 transition hover:border-[#0f2942]/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => abrirEdicao(edicao)}
                  className="h-24 w-[4.5rem] shrink-0 cursor-pointer overflow-hidden rounded border border-stone-200 bg-stone-100"
                >
                  {edicao.capa_url ? (
                    <img
                      src={edicao.capa_url}
                      alt={edicao.titulo}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PdfCapaPreview
                      pdfUrl={edicao.pdf_url}
                      titulo={edicao.titulo}
                      numeroEdicao={edicao.numero_edicao}
                      dataPublicacao={edicao.data_publicacao}
                    />
                  )}
                </button>

                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    <span className="font-semibold text-[#0f2942]">
                      Edição {edicao.numero_edicao}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-stone-400" />
                      {formatarDataBR(edicao.data_publicacao)}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-stone-900">
                    {edicao.titulo}
                  </h3>
                  {edicao.descricao && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-stone-600">
                      {edicao.descricao}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => abrirEdicao(edicao)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2942] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#163a5c]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Ler na tela
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void baixarArquivoPdf(
                      edicao.pdf_url,
                      `JC-Edicao-${edicao.numero_edicao}-${edicao.data_publicacao}.pdf`,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar
                </button>
                <button
                  type="button"
                  onClick={() => void compartilharEdicao(edicao)}
                  className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white p-2 text-stone-700 hover:bg-stone-50"
                  title="Compartilhar"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Paginação */}
      {!carregando && totalPaginas > 1 && (
        <nav
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
          aria-label="Paginação de edições"
        >
          <button
            type="button"
            disabled={paginaSegura <= 1}
            onClick={() => irParaPagina(paginaSegura - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>

          {Array.from({ length: totalPaginas }, (_, idx) => idx + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => irParaPagina(num)}
              className={`min-w-[36px] rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                num === paginaSegura
                  ? 'border-[#0f2942] bg-[#0f2942] text-white'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            disabled={paginaSegura >= totalPaginas}
            onClick={() => irParaPagina(paginaSegura + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-40"
          >
            Próxima
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}

      <PdfViewerModal edicao={edicaoAberta} onClose={fecharEdicao} />
    </main>
  );
}
