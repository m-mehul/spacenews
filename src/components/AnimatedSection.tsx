import { useInView } from '../hooks/useInView';
import type { ReactNode } from 'react';

interface AnimatedSectionProps {
  id: string;
  children: ReactNode;
  className?: string;
}

/** Wraps a section with scroll-triggered fade-in-up animation. */
export default function AnimatedSection({ id, children, className = '' }: AnimatedSectionProps) {
  const [ref, inView] = useInView<HTMLElement>(0.1);

  return (
    <section
      ref={ref}
      id={id}
      className={`section-padding transition-all duration-700 ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
      } ${className}`}
    >
      {children}
    </section>
  );
}
