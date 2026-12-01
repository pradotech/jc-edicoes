export function Footer() {
  const anoAtual = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-neutral-500 sm:flex-row sm:px-6 lg:px-8">
        <p className="font-medium text-neutral-700">
          JC — Jornal da Cidade • Acervo Digital
        </p>
        <p>© {anoAtual} Jornal da Cidade. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
