import logoJcImg from '../logo-jc.jpeg';

interface LogoJCProps {
  className?: string;
  imgClassName?: string;
}

export function LogoJC({
  className = '',
  imgClassName = 'h-10 w-auto sm:h-11',
}: LogoJCProps) {
  return (
    <div className={`flex items-center ${className}`}>
      <img
        src={logoJcImg}
        alt="JC — Jornal da Cidade"
        className={`object-contain ${imgClassName}`}
      />
    </div>
  );
}
