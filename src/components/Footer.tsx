export default function Footer() {
  return (
    <footer className="border-t border-glass-border bg-void/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-text-dim">
        <div className="flex items-center gap-2">
          <span className="text-base">🚀</span>
          <span className="font-semibold text-white">Space Hopper</span>
          <span className="text-text-dim/50">·</span>
          <span>Powered by NASA Open APIs</span>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="https://api.nasa.gov"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            NASA API
          </a>
          <a
            href="https://github.com/m-mehul/spacenews"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            GitHub
          </a>
          <span className="text-text-dim/40">
            © {new Date().getFullYear()}
          </span>
        </div>
      </div>
    </footer>
  );
}
