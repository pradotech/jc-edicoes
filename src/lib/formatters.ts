import type { Edicao } from '../types/edicao';

export function formatarDataBR(dataIso: string): string {
  if (!dataIso) return '';
  const [ano, mes, dia] = dataIso.split('T')[0].split('-');
  if (!ano || !mes || !dia) return dataIso;
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataExtenso(dataIso: string): string {
  if (!dataIso) return '';
  const [ano, mes, dia] = dataIso.split('T')[0].split('-').map(Number);
  if (!ano || !mes || !dia) return dataIso;
  const data = new Date(ano, mes - 1, dia);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(data);
}

export function formatarDiaSemanaData(dataIso: string): string {
  if (!dataIso) return '';
  const [ano, mes, dia] = dataIso.split('T')[0].split('-').map(Number);
  if (!ano || !mes || !dia) return dataIso;
  const data = new Date(ano, mes - 1, dia);
  const texto = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(data);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export const NOMES_MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function parseDataLocal(dataIso: string): Date {
  const [ano, mes, dia] = dataIso.split('T')[0].split('-').map(Number);
  return new Date(ano, (mes || 1) - 1, dia || 1);
}

export function diferencaDiasAbs(dataA: string, dataB: string): number {
  const msPorDia = 1000 * 60 * 60 * 24;
  const a = parseDataLocal(dataA).getTime();
  const b = parseDataLocal(dataB).getTime();
  return Math.round(Math.abs(a - b) / msPorDia);
}

export function encontrarEdicaoPorDataOuProxima(
  edicoes: Edicao[],
  dataAlvoIso: string,
  maxDiasDiferenca = 15,
): { edicao: Edicao; exata: boolean; diferencaDias: number } | null {
  if (edicoes.length === 0) return null;

  let melhor: Edicao | null = null;
  let menorDiff = Infinity;

  for (const ed of edicoes) {
    const diff = diferencaDiasAbs(ed.data_publicacao, dataAlvoIso);
    if (diff < menorDiff) {
      menorDiff = diff;
      melhor = ed;
    }
  }

  if (!melhor || menorDiff > maxDiasDiferenca) {
    return null;
  }

  return {
    edicao: melhor,
    exata: menorDiff === 0,
    diferencaDias: menorDiff,
  };
}

export interface ItemMaquinaDoTempo {
  anosAtras: number;
  label: string;
  edicao: Edicao;
}

export function buscarMaquinaDoTempo(
  edicoes: Edicao[],
  referencia: Date = new Date(),
): ItemMaquinaDoTempo[] {
  const anoAtual = referencia.getFullYear();
  const mesAtual = referencia.getMonth() + 1;
  const diaAtual = referencia.getDate();

  const marcos = [1, 2, 5, 10, 15, 20];
  const resultados: ItemMaquinaDoTempo[] = [];

  for (const anos of marcos) {
    const anoAlvo = anoAtual - anos;
    const mesStr = String(mesAtual).padStart(2, '0');
    const diaStr = String(diaAtual).padStart(2, '0');
    const dataAlvo = `${anoAlvo}-${mesStr}-${diaStr}`;

    const match = encontrarEdicaoPorDataOuProxima(edicoes, dataAlvo, 15);
    if (match) {
      resultados.push({
        anosAtras: anos,
        label: anos === 1 ? 'Há 1 ano' : `Há ${anos} anos`,
        edicao: match.edicao,
      });
    }
  }

  return resultados;
}

export function extrairAnoMes(dataIso: string): string {
  return dataIso.slice(0, 7); // YYYY-MM
}

export function formatarMesAno(anoMes: string): string {
  const [ano, mes] = anoMes.split('-').map(Number);
  if (!ano || !mes) return anoMes;
  const data = new Date(ano, mes - 1, 1);
  const texto = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(data);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export async function baixarArquivoPdf(url: string, nomeArquivo: string): Promise<void> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Falha ao baixar');
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = nomeArquivo.endsWith('.pdf') ? nomeArquivo : `${nomeArquivo}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function compartilharEdicao(
  edicao: Edicao,
): Promise<'shared' | 'copied' | 'cancelled'> {
  const url = `${window.location.origin}/?edicao=${encodeURIComponent(edicao.id)}`;
  const titulo = `${edicao.titulo} (Ed. ${edicao.numero_edicao}) — Jornal da Cidade`;

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title: titulo,
        text: `Leia a edição ${edicao.numero_edicao} do Jornal da Cidade:`,
        url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Continua para o fallback de cópia caso navigator.share falhe
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(url);
    return 'copied';
  }

  return 'cancelled';
}
