import { Cake, CalendarDays, Clock, Eye, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  buscarMaquinaDoTempo,
  encontrarEdicaoPorDataOuProxima,
  formatarDataBR,
  formatarDiaSemanaData,
  NOMES_MESES_CURTOS,
} from '../lib/formatters';
import type { Edicao } from '../types/edicao';
import { PdfCapaPreview } from './PdfCapaPreview';

type AbaExploracao = 'data' | 'nascimento' | 'maquina';

const MOSTRAR_ABAS_ESPECIAIS = false;

interface BarraExploracaoEditorialProps {
  edicoes: Edicao[];
  anosDisponiveis: string[];
  anoSelecionado: string;
  mesSelecionado: string;
  mesesDisponiveisNoAno: number[];
  busca: string;
  onBuscaChange: (valor: string) => void;
  onSelecionarAno: (ano: string) => void;
  onSelecionarMes: (mes: string) => void;
  onAbrirEdicao: (edicao: Edicao) => void;
}

export function BarraExploracaoEditorial({
  edicoes,
  anosDisponiveis,
  anoSelecionado,
  mesSelecionado,
  mesesDisponiveisNoAno,
  busca,
  onBuscaChange,
  onSelecionarAno,
  onSelecionarMes,
  onAbrirEdicao,
}: BarraExploracaoEditorialProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaExploracao>('data');
  const agora = useMemo(() => new Date(), []);

  // Estado "Dia em que você nasceu"
  const [dia, setDia] = useState('');
  const [mes, setMes] = useState('');
  const [ano, setAno] = useState('');
  const [resultadoBuscaData, setResultadoBuscaData] = useState<{
    status: 'idle' | 'found' | 'not_found';
    edicao?: Edicao;
    exata?: boolean;
  }>({ status: 'idle' });

  const anosSelect = useMemo(() => {
    const anoMax = agora.getFullYear();
    const lista: number[] = [];
    for (let y = anoMax; y >= 1950; y--) {
      lista.push(y);
    }
    return lista;
  }, [agora]);

  const itensMaquinaDoTempo = useMemo(
    () => buscarMaquinaDoTempo(edicoes, agora),
    [edicoes, agora],
  );

  const dataReferenciaTexto = useMemo(() => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: 'numeric',
      month: 'long',
    }).format(agora);
  }, [agora]);

  function handleBuscarData(e: FormEvent) {
    e.preventDefault();
    if (!dia || !mes || !ano) return;

    const dataIso = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    const encontrado = encontrarEdicaoPorDataOuProxima(edicoes, dataIso, 15);

    if (encontrado) {
      setResultadoBuscaData({
        status: 'found',
        edicao: encontrado.edicao,
        exata: encontrado.exata,
      });
    } else {
      setResultadoBuscaData({ status: 'not_found' });
    }
  }

  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      {/* Faixa superior institucional com abas */}
      <div className="flex flex-col justify-between gap-4 border-b border-stone-200 bg-[#0f2942] px-5 py-4 text-white sm:flex-row sm:items-center sm:px-6">
        <div>
          <h2 className="font-serif text-xl font-bold tracking-tight">
            Explore o Acervo do Jornal da Cidade
          </h2>
        </div>

        {/* Seletor de modos */}
        <div className="flex flex-wrap gap-1.5 rounded-lg bg-white/10 p-1">
          <button
            type="button"
            onClick={() => setAbaAtiva('data')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              abaAtiva === 'data'
                ? 'bg-white text-[#0f2942] shadow-sm'
                : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Por Ano e Mês</span>
          </button>

          {MOSTRAR_ABAS_ESPECIAIS && (
            <>
              <button
                type="button"
                onClick={() => setAbaAtiva('nascimento')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  abaAtiva === 'nascimento'
                    ? 'bg-white text-[#0f2942] shadow-sm'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                <Cake className="h-3.5 w-3.5" />
                <span>Dia em que Nasceu</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva('maquina')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  abaAtiva === 'maquina'
                    ? 'bg-white text-[#0f2942] shadow-sm'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Máquina do Tempo</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Conteúdo da aba ativa */}
      <div className="p-5 sm:px-6 sm:py-5">
        {abaAtiva === 'data' && (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1 space-y-3">
              {anosDisponiveis.length > 0 ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      Ano:
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelecionarAno('todos')}
                      className={`rounded-md border px-3 py-1 text-xs font-semibold transition ${
                        anoSelecionado === 'todos'
                          ? 'border-[#0f2942] bg-[#0f2942] text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      Todos
                    </button>
                    {anosDisponiveis.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => onSelecionarAno(a)}
                        className={`rounded-md border px-3 py-1 text-xs font-semibold transition ${
                          anoSelecionado === a
                            ? 'border-[#0f2942] bg-[#0f2942] text-white'
                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                        }`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>

                  {anoSelecionado !== 'todos' && mesesDisponiveisNoAno.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-stone-100 pt-2.5">
                      <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                        Mês:
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelecionarMes('todos')}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                          mesSelecionado === 'todos'
                            ? 'bg-[#0f2942]/10 font-semibold text-[#0f2942]'
                            : 'text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        Todos
                      </button>
                      {mesesDisponiveisNoAno.map((mesNum) => (
                        <button
                          key={mesNum}
                          type="button"
                          onClick={() => onSelecionarMes(String(mesNum))}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                            mesSelecionado === String(mesNum)
                              ? 'bg-[#0f2942]/10 font-semibold text-[#0f2942]'
                              : 'text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          {NOMES_MESES_CURTOS[mesNum - 1]}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-stone-500">
                  Os filtros de ano e mês aparecerão assim que as edições forem publicadas.
                </p>
              )}
            </div>

            <div className="relative w-full shrink-0 lg:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={busca}
                onChange={(e) => onBuscaChange(e.target.value)}
                placeholder="Buscar por título ou nº da edição..."
                className="w-full rounded-lg border border-stone-300 bg-stone-50 py-2.5 pr-3 pl-9 text-xs text-stone-900 placeholder:text-stone-400 focus:border-[#0f2942] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {abaAtiva === 'nascimento' && (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-md">
              <h3 className="font-serif text-base font-bold text-stone-900">
                Qual foi a manchete do dia em que você nasceu?
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Informe sua data de nascimento ou qualquer data especial para encontrar a
                capa correspondente no acervo.
              </p>
            </div>

            <form
              onSubmit={handleBuscarData}
              className="flex flex-wrap items-center gap-2"
            >
              <select
                value={dia}
                onChange={(e) => setDia(e.target.value)}
                required
                aria-label="Dia"
                className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-800 focus:border-[#0f2942] focus:bg-white focus:outline-none"
              >
                <option value="">Dia</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={String(d)}>
                    {String(d).padStart(2, '0')}
                  </option>
                ))}
              </select>

              <select
                value={mes}
                onChange={(e) => setMes(e.target.value)}
                required
                aria-label="Mês"
                className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-800 focus:border-[#0f2942] focus:bg-white focus:outline-none"
              >
                <option value="">Mês</option>
                {NOMES_MESES_CURTOS.map((nome, idx) => (
                  <option key={nome} value={String(idx + 1)}>
                    {nome}
                  </option>
                ))}
              </select>

              <select
                value={ano}
                onChange={(e) => setAno(e.target.value)}
                required
                aria-label="Ano"
                className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-800 focus:border-[#0f2942] focus:bg-white focus:outline-none"
              >
                <option value="">Ano</option>
                {anosSelect.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#163a5c]"
              >
                <Search className="h-3.5 w-3.5" />
                Encontrar capa
              </button>
            </form>

            {resultadoBuscaData.status === 'found' && resultadoBuscaData.edicao && (
              <button
                type="button"
                onClick={() => onAbrirEdicao(resultadoBuscaData.edicao!)}
                className="flex items-center gap-3 rounded-lg border border-[#0f2942]/30 bg-[#0f2942]/5 px-3 py-2 text-left transition hover:bg-[#0f2942]/10"
              >
                <div className="h-12 w-9 shrink-0 overflow-hidden rounded border border-stone-200 bg-white">
                  {resultadoBuscaData.edicao.capa_url ? (
                    <img
                      src={resultadoBuscaData.edicao.capa_url}
                      alt={resultadoBuscaData.edicao.titulo}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PdfCapaPreview
                      pdfUrl={resultadoBuscaData.edicao.pdf_url}
                      titulo={resultadoBuscaData.edicao.titulo}
                      numeroEdicao={resultadoBuscaData.edicao.numero_edicao}
                      dataPublicacao={resultadoBuscaData.edicao.data_publicacao}
                    />
                  )}
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-stone-500">
                    {resultadoBuscaData.exata ? 'Edição exata' : 'Edição mais próxima'}
                  </span>
                  <span className="block text-xs font-bold text-[#0f2942]">
                    Ed. {resultadoBuscaData.edicao.numero_edicao} •{' '}
                    {formatarDataBR(resultadoBuscaData.edicao.data_publicacao)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-700">
                    <Eye className="h-3 w-3" /> Ler agora
                  </span>
                </div>
              </button>
            )}

            {resultadoBuscaData.status === 'not_found' && (
              <span className="text-xs font-medium text-stone-500">
                Nenhuma edição encontrada próxima a essa data.
              </span>
            )}
          </div>
        )}

        {abaAtiva === 'maquina' && (
          <div>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-stone-900">
                O que era notícia próximo a {dataReferenciaTexto} em outros anos
              </h3>
              <span className="text-xs text-stone-500">
                Clique em uma edição para viajar no tempo
              </span>
            </div>

            {itensMaquinaDoTempo.length === 0 ? (
              <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50 p-4 text-center text-xs text-stone-500">
                Ainda não há edições de anos anteriores próximas a esta data no acervo.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {itensMaquinaDoTempo.map((item) => (
                  <button
                    key={item.anosAtras}
                    type="button"
                    onClick={() => onAbrirEdicao(item.edicao)}
                    className="flex items-center gap-3 rounded-lg border border-stone-200 bg-stone-50/70 p-2.5 text-left transition hover:border-[#0f2942]/40 hover:bg-white"
                  >
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded border border-stone-200 bg-white">
                      {item.edicao.capa_url ? (
                        <img
                          src={item.edicao.capa_url}
                          alt={item.edicao.titulo}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <PdfCapaPreview
                          pdfUrl={item.edicao.pdf_url}
                          titulo={item.edicao.titulo}
                          numeroEdicao={item.edicao.numero_edicao}
                          dataPublicacao={item.edicao.data_publicacao}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded bg-[#0f2942] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        {item.label}
                      </span>
                      <span className="mt-1 block truncate text-xs font-bold text-stone-900">
                        Edição {item.edicao.numero_edicao}
                      </span>
                      <span className="block text-[11px] leading-tight text-stone-500">
                        {formatarDiaSemanaData(item.edicao.data_publicacao)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
