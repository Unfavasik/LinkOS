import React from 'react';
import { reportError } from '../lib/reportError';
import { isChunkLoadError, tryChunkReloadOnce } from '../lib/chunkReload';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  context?: string;
  title?: string;
  description?: string;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const errorMessage =
      error instanceof Error && error.message
        ? error.message
        : 'Something unexpected went wrong.';
    return { hasError: true, errorMessage };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo): void {
    if (isChunkLoadError(error) && tryChunkReloadOnce()) {
      return;
    }
    reportError(this.props.context || 'ErrorBoundary', error, {
      componentStack: errorInfo.componentStack,
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    const title = this.props.title || 'Something went wrong';
    const description =
      this.props.description ||
      'We hit an unexpected error while rendering this section. You can try again or reload the page.';

    return (
      <div
        role="alert"
        className="min-h-[320px] w-full flex items-center justify-center p-6 bg-[#F2F2F7] text-[#1C1C1E]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FF3B30]/10 text-[#FF3B30] text-lg font-bold">
            !
          </div>
          <h2 className="text-[17px] font-bold tracking-tight text-[#111827]">
            {title}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
            {description}
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-xl bg-[#F2F2F7] px-3 py-2 text-[12px] font-mono text-[#48484A] break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="rounded-xl border border-[#D1D1D6] bg-white px-4 py-2 text-[13px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-xl bg-[#007AFF] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
