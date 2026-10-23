interface SectionHeaderProps {
  tag: string;
  title: string;
  subtitle?: string;
}

export default function SectionHeader({ tag, title, subtitle }: SectionHeaderProps) {
  return (
    <div className="mb-10 text-center">
      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold mono tracking-widest uppercase bg-accent/10 text-accent-bright border border-accent/20 mb-4">
        {tag}
      </span>
      <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-white to-text-dim bg-clip-text text-transparent">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-text-dim max-w-2xl mx-auto text-sm sm:text-base">{subtitle}</p>
      )}
    </div>
  );
}
