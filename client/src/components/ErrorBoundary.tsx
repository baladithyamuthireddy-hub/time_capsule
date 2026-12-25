import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught UI error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="flex min-h-svh flex-col items-center justify-center px-6 text-center"
          style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        >
          <h1 className="text-2xl font-semibold tracking-tight">Something interrupted the view</h1>
          <p className="tc-text-muted mt-3 max-w-md text-sm">
            An unexpected rendering error occurred. Reload the page to restore TIME CAPSULE.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tc-cta mt-6 rounded-lg px-5 py-2.5 text-sm font-medium transition-[background-color,transform] duration-150 ease-out active:scale-[0.96]"
          >
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
