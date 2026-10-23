import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Called when the 3D scene fails so the loading screen can be dismissed. */
  onError?: () => void;
}

interface State {
  failed: boolean;
}

/** Catches WebGL / texture failures and shows a static backdrop instead of a blank hero. */
export default class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('3D scene unavailable, using static backdrop.', error, info.componentStack);
    this.props.onError?.();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <div
          className="w-[min(70vw,520px)] aspect-square rounded-full opacity-80"
          style={{
            background:
              'radial-gradient(circle at 35% 35%, #4a7bd8 0%, #1d3f8a 35%, #0b1a44 65%, transparent 72%)',
            boxShadow: '0 0 120px 20px rgba(76, 140, 255, 0.25)',
          }}
        />
      </div>
    );
  }
}
