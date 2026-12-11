import logoJcImg from '../logo-jc.jpeg';
import logoIconImg from '../logo.jpeg';

interface LogoJCProps {
  className?: string;
  imgClassName?: string;
}

export function LogoJC({
  className = '',
  imgClassName = 'h-10 w-auto sm:h-16 md:h-20',
}: LogoJCProps) {
  return (
    <div
      className={`flex min-w-0 max-w-full items-center gap-2 sm:gap-3 ${className}`}
    >
      <img
        src={logoIconImg}
        alt="Símbolo JC"
        className={`shrink-0 object-contain ${imgClassName}`}
      />
      <img
        src={logoJcImg}
        alt="JC — Jornal da Cidade"
        className={`min-w-0 object-contain ${imgClassName}`}
      />
    </div>
  );
}
