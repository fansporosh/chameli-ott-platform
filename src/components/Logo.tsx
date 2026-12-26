interface LogoProps {
  className?: string;
}

/** The Chameli wordmark in its original colours, with the white jasmine over the "i". */
export default function Logo({ className = 'h-8' }: LogoProps) {
  return (
    <img
      src="/Screenshot_2026-06-06_at_9.00.08_PM-removebg-preview.png"
      alt="Chameli"
      className={`${className} w-auto object-contain`}
    />
  );
}
