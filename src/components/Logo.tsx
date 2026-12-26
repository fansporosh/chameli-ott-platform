interface LogoProps {
  className?: string;
}

/** The Chameli wordmark in the logo orange, with the white jasmine over the "i". */
export default function Logo({ className = 'h-8' }: LogoProps) {
  return (
    <img
      src="/chameli-wordmark.png"
      alt="Chameli"
      className={`${className} w-auto object-contain`}
    />
  );
}
