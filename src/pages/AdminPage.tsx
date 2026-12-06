import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { LogoJC } from '../components/LogoJC';
import { PdfViewerModal } from '../components/PdfViewerModal';
import { useAuth } from '../hooks/useAuth';
import { useEdicoes } from '../hooks/useEdicoes';
import { formatarDataBR } from '../lib/formatters';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { loginAdmin, logoutAdmin } from '../services/authService';
import {
  atualizarEdicao,
  criarEdicao,
  excluirEdicao,
  gerarESalvarCapaEdicao,
  salvarOrdemEdicoes,
} from '../services/edicoesService';
import type { Edicao } from '../types/edicao';

function dataHojeIso(): string {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function AdminPage() {
  const { autenticado, carregando: carregandoAuth, session } = useAuth();
  const { edicoes, carregando: carregandoEdicoes } = useEdicoes();

  // Estado do login
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erroLogin, setErroLogin] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  // Estado do formulário de nova edição
  const [titulo, setTitulo] = useState('');
  const [numeroEdicao, setNumeroEdicao] = useState('');
  const [dataPublicacao, setDataPublicacao] = useState(dataHojeIso);
  const [ordemExibicao, setOrdemExibicao] = useState('');
  const [descricao, setDescricao] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [capaFile, setCapaFile] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [sucessoForm, setSucessoForm] = useState<string | null>(null);

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const capaInputRef = useRef<HTMLInputElement | null>(null);

  // Estado de edição de metadados e exclusão
  const [edicaoParaEditar, setEdicaoParaEditar] = useState<Edicao | null>(null);
  const [editTitulo, setEditTitulo] = useState('');
  const [editNumero, setEditNumero] = useState('');
  const [editData, setEditData] = useState('');
  const [editOrdem, setEditOrdem] = useState('');
  const [editDescricao, setEditDescricao] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [reordenando, setReordenando] = useState(false);
  const [gerandoCapasProgresso, setGerandoCapasProgresso] = useState<string | null>(
    null,
  );

  const [idConfirmandoExclusao, setIdConfirmandoExclusao] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [edicaoVisualizando, setEdicaoVisualizando] = useState<Edicao | null>(null);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setErroLogin(null);
    setEntrando(true);
    try {
      await loginAdmin(email, senha);
      setSenha('');
    } catch (err) {
      setErroLogin(
        err instanceof Error ? err.message : 'E-mail ou senha inválidos.',
      );
    } finally {
      setEntrando(false);
    }
  }

  async function handlePublicar(e: FormEvent) {
    e.preventDefault();
    setErroForm(null);
    setSucessoForm(null);

    if (!pdfFile) {
      setErroForm('Selecione o arquivo PDF da edição.');
      return;
    }

    if (pdfFile.type !== 'application/pdf' && !pdfFile.name.toLowerCase().endsWith('.pdf')) {
      setErroForm('O arquivo principal precisa ser um PDF válido.');
      return;
    }

    const ordemNum =
      ordemExibicao.trim() !== '' ? Number.parseInt(ordemExibicao, 10) : null;

    setEnviando(true);
    try {
      await criarEdicao(
        {
          titulo,
          numero_edicao: numeroEdicao,
          data_publicacao: dataPublicacao,
          descricao,
          ordem_exibicao: Number.isFinite(ordemNum) ? ordemNum : null,
        },
        pdfFile,
        capaFile,
      );

      setTitulo('');
      setNumeroEdicao('');
      setDataPublicacao(dataHojeIso());
      setOrdemExibicao('');
      setDescricao('');
      setPdfFile(null);
      setCapaFile(null);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
      if (capaInputRef.current) capaInputRef.current.value = '';

      setSucessoForm(
        'Edição publicada com sucesso! Ela já está visível para os leitores em tempo real.',
      );
    } catch (err) {
      setErroForm(
        err instanceof Error ? err.message : 'Erro ao publicar edição.',
      );
    } finally {
      setEnviando(false);
    }
  }

  function abrirEdicao(edicao: Edicao) {
    setEdicaoParaEditar(edicao);
    setEditTitulo(edicao.titulo);
    setEditNumero(edicao.numero_edicao);
    setEditData(edicao.data_publicacao);
    setEditOrdem(
      edicao.ordem_exibicao !== null ? String(edicao.ordem_exibicao) : '',
    );
    setEditDescricao(edicao.descricao ?? '');
  }

  async function handleSalvarEdicao(e: FormEvent) {
    e.preventDefault();
    if (!edicaoParaEditar) return;
    const ordemNum =
      editOrdem.trim() !== '' ? Number.parseInt(editOrdem, 10) : null;

    setSalvandoEdicao(true);
    try {
      await atualizarEdicao(edicaoParaEditar.id, {
        titulo: editTitulo,
        numero_edicao: editNumero,
        data_publicacao: editData,
        descricao: editDescricao,
        ordem_exibicao: Number.isFinite(ordemNum) ? ordemNum : null,
      });
      setEdicaoParaEditar(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar edição.');
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function moverEdicao(indiceAtual: number, direcao: -1 | 1) {
    const novoIndice = indiceAtual + direcao;
    if (novoIndice < 0 || novoIndice >= edicoes.length || reordenando) return;

    const novaLista = [...edicoes];
    const [itemMovido] = novaLista.splice(indiceAtual, 1);
    novaLista.splice(novoIndice, 0, itemMovido);

    setReordenando(true);
    try {
      await salvarOrdemEdicoes(
        novaLista.map((item, idx) => ({
          id: item.id,
          ordem_exibicao: idx + 1,
        })),
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao reordenar edições.');
    } finally {
      setReordenando(false);
    }
  }

  async function handleGerarCapasFaltantes() {
    const semCapa = edicoes.filter((ed) => !ed.capa_url);
    if (semCapa.length === 0 || gerandoCapasProgresso) return;

    try {
      for (let i = 0; i < semCapa.length; i++) {
        setGerandoCapasProgresso(`${i + 1} de ${semCapa.length}`);
        await gerarESalvarCapaEdicao(semCapa[i]);
      }
      setSucessoForm(
        `${semCapa.length} capa(s) gerada(s) com sucesso! O carregamento do portal agora será instantâneo.`,
      );
    } catch (err) {
      alert(
        err instanceof Error ? err.message : 'Erro ao gerar capas das edições.',
      );
    } finally {
      setGerandoCapasProgresso(null);
    }
  }

  async function handleExcluir(edicao: Edicao) {
    setExcluindoId(edicao.id);
    try {
      await excluirEdicao(edicao);
      setIdConfirmandoExclusao(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir edição.');
    } finally {
      setExcluindoId(null);
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <span>Configuração do Supabase pendente</span>
          </div>
          <p className="mt-2 leading-relaxed">
            Para usar o painel administrativo, configure as variáveis{' '}
            <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo{' '}
            <code>.env</code> e crie seu usuário administrador no painel de Authentication
            do Supabase.
          </p>
        </div>
      </main>
    );
  }

  if (carregandoAuth) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#0f2942]" />
      </main>
    );
  }

  if (!autenticado) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex justify-center border-b border-neutral-100 pb-5">
            <LogoJC imgClassName="h-14 w-auto" />
          </div>

          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f2942]/10 text-[#0f2942]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-neutral-900">
                Painel Administrativo
              </h1>
              <p className="text-xs text-neutral-500">
                Acesso restrito para publicação de edições do JC
              </p>
            </div>
          </div>

          {erroLogin && (
            <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{erroLogin}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                E-mail do administrador
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@jornaldacidade.com.br"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="senha"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Senha
              </label>
              <input
                id="senha"
                type="password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={entrando}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#163a5c] disabled:opacity-60"
            >
              {entrando && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{entrando ? 'Entrando...' : 'Entrar no painel'}</span>
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Cabeçalho do painel */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold text-neutral-900">
            Gerenciar Edições do JC
          </h1>
          <p className="text-sm text-neutral-500">
            Conectado como <span className="font-medium text-neutral-700">{session?.user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logoutAdmin()}
          className="inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Formulário de Upload */}
        <section className="lg:col-span-5">
          <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 font-serif text-lg font-bold text-neutral-900">
              Publicar nova edição
            </h2>
            <p className="mb-5 text-xs text-neutral-500">
              Ao enviar, a edição fica disponível imediatamente para todos os leitores.
            </p>

            {erroForm && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erroForm}</span>
              </div>
            )}

            {sucessoForm && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{sucessoForm}</span>
              </div>
            )}

            <form onSubmit={(e) => void handlePublicar(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="titulo"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Título da edição *
                </label>
                <input
                  id="titulo"
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Jornal da Cidade — Edição Semanal"
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="numeroEdicao"
                    className="mb-1 block text-xs font-semibold text-neutral-700"
                  >
                    Nº da edição *
                  </label>
                  <input
                    id="numeroEdicao"
                    type="text"
                    required
                    value={numeroEdicao}
                    onChange={(e) => setNumeroEdicao(e.target.value)}
                    placeholder="Ex: 1452"
                    className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dataPublicacao"
                    className="mb-1 block text-xs font-semibold text-neutral-700"
                  >
                    Data de publicação *
                  </label>
                  <input
                    id="dataPublicacao"
                    type="date"
                    required
                    value={dataPublicacao}
                    onChange={(e) => setDataPublicacao(e.target.value)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ordemExibicao"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Ordem de exibição (opcional)
                </label>
                <input
                  id="ordemExibicao"
                  type="number"
                  min={1}
                  value={ordemExibicao}
                  onChange={(e) => setOrdemExibicao(e.target.value)}
                  placeholder="Ex: 1 para aparecer primeiro (vazio = ordem por data)"
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="descricao"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Resumo / Manchetes (opcional)
                </label>
                <textarea
                  id="descricao"
                  rows={3}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Principais destaques desta edição..."
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-[#0f2942] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pdfFile"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Arquivo PDF da edição *
                </label>
                <label
                  htmlFor="pdfFile"
                  className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-neutral-300 bg-neutral-50 px-3 py-3 text-xs text-neutral-600 transition hover:border-[#0f2942] hover:bg-neutral-100"
                >
                  <FileUp className="h-5 w-5 shrink-0 text-[#0f2942]" />
                  <span className="truncate">
                    {pdfFile ? pdfFile.name : 'Clique para selecionar o arquivo .pdf'}
                  </span>
                </label>
                <input
                  ref={pdfInputRef}
                  id="pdfFile"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </div>

              <div>
                <label
                  htmlFor="capaFile"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Imagem da capa (opcional)
                </label>
                <label
                  htmlFor="capaFile"
                  className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-neutral-300 bg-neutral-50 px-3 py-3 text-xs text-neutral-600 transition hover:border-[#0f2942] hover:bg-neutral-100"
                >
                  <ImageIcon className="h-5 w-5 shrink-0 text-neutral-500" />
                  <span className="truncate">
                    {capaFile
                      ? capaFile.name
                      : 'Opcional: se não enviar, será gerada automaticamente do PDF'}
                  </span>
                </label>
                <input
                  ref={capaInputRef}
                  id="capaFile"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setCapaFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </div>

              <button
                type="submit"
                disabled={enviando}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#163a5c] disabled:opacity-60"
              >
                {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{enviando ? 'Enviando edição...' : 'Publicar edição'}</span>
              </button>
            </form>
          </div>
        </section>

        {/* Lista de edições publicadas */}
        <section className="lg:col-span-7">
          <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-6 py-4">
              <h2 className="font-serif text-lg font-bold text-neutral-900">
                Edições publicadas ({edicoes.length})
              </h2>

              {edicoes.some((ed) => !ed.capa_url) && (
                <button
                  type="button"
                  disabled={Boolean(gerandoCapasProgresso)}
                  onClick={() => void handleGerarCapasFaltantes()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#0f2942] bg-[#0f2942]/5 px-3 py-1.5 text-xs font-semibold text-[#0f2942] transition hover:bg-[#0f2942] hover:text-white disabled:opacity-60"
                >
                  {gerandoCapasProgresso ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Gerando {gerandoCapasProgresso}...</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>
                        Gerar capas faltantes (
                        {edicoes.filter((ed) => !ed.capa_url).length})
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>

            {carregandoEdicoes ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#0f2942]" />
              </div>
            ) : edicoes.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">
                Nenhuma edição publicada até o momento.
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200">
                {edicoes.map((edicao, index) => (
                  <li
                    key={edicao.id}
                    className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        <span className="rounded bg-neutral-100 px-2 py-0.5 font-semibold text-neutral-700">
                          Ed. {edicao.numero_edicao}
                        </span>
                        <span>{formatarDataBR(edicao.data_publicacao)}</span>
                        {edicao.ordem_exibicao !== null && (
                          <span className="rounded bg-[#0f2942]/10 px-2 py-0.5 font-semibold text-[#0f2942]">
                            Posição #{edicao.ordem_exibicao}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate font-serif text-base font-bold text-neutral-900">
                        {edicao.titulo}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={index === 0 || reordenando}
                        onClick={() => void moverEdicao(index, -1)}
                        className="inline-flex items-center justify-center rounded border border-neutral-300 p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-30"
                        title="Subir posição"
                        aria-label="Subir posição"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={index === edicoes.length - 1 || reordenando}
                        onClick={() => void moverEdicao(index, 1)}
                        className="inline-flex items-center justify-center rounded border border-neutral-300 p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-30"
                        title="Descer posição"
                        aria-label="Descer posição"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEdicaoVisualizando(edicao)}
                        className="inline-flex items-center gap-1 rounded border border-neutral-300 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                        title="Visualizar PDF"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver
                      </button>

                      <button
                        type="button"
                        onClick={() => abrirEdicao(edicao)}
                        className="inline-flex items-center gap-1 rounded border border-neutral-300 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                        title="Editar informações"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>

                      {idConfirmandoExclusao === edicao.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={excluindoId === edicao.id}
                            onClick={() => void handleExcluir(edicao)}
                            className="rounded bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {excluindoId === edicao.id ? 'Excluindo...' : 'Confirmar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setIdConfirmandoExclusao(null)}
                            className="rounded border border-neutral-300 px-2 py-1.5 text-xs text-neutral-600 hover:bg-neutral-50"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIdConfirmandoExclusao(edicao.id)}
                          className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          title="Excluir edição"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Modal de edição rápida de metadados */}
      {edicaoParaEditar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-neutral-900">
                Editar informações
              </h3>
              <button
                type="button"
                onClick={() => setEdicaoParaEditar(null)}
                className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSalvarEdicao(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={editTitulo}
                  onChange={(e) => setEditTitulo(e.target.value)}
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-[#0f2942] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Nº da edição
                  </label>
                  <input
                    type="text"
                    required
                    value={editNumero}
                    onChange={(e) => setEditNumero(e.target.value)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-[#0f2942] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={editData}
                    onChange={(e) => setEditData(e.target.value)}
                    className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-[#0f2942] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Ordem de exibição (opcional)
                </label>
                <input
                  type="number"
                  min={1}
                  value={editOrdem}
                  onChange={(e) => setEditOrdem(e.target.value)}
                  placeholder="Vazio = ordenar pela data"
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-[#0f2942] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Resumo / Manchetes
                </label>
                <textarea
                  rows={3}
                  value={editDescricao}
                  onChange={(e) => setEditDescricao(e.target.value)}
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-[#0f2942] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEdicaoParaEditar(null)}
                  className="rounded-md border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoEdicao}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163a5c] disabled:opacity-60"
                >
                  {salvandoEdicao && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Salvar alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PdfViewerModal
        edicao={edicaoVisualizando}
        onClose={() => setEdicaoVisualizando(null)}
      />
    </main>
  );
}
