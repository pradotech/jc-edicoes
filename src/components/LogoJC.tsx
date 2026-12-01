import logoJcImg from '../logo-jc.jpeg';
import logoIconImg from '../logo.jpeg';

interface LogoJCProps {
  className?: string;
  imgClassName?: string;
}

export function LogoJC({
  className = '',
  imgClassName = 'h-10 w-auto sm:h-11',
}: LogoJCProps) {
  return (
    <div className={`flex items-center gap-2.5 sm:gap-3 ${className}`}>
      <img
        src={logoIconImg}
        alt="Símbolo JC"
        className={`object-contain ${imgClassName}`}
      />
      <img
        src={logoJcImg}
        alt="JC — Jornal da Cidade"
        className={`object-contain ${imgClassName}`}
      />
    </div>
  );
}
