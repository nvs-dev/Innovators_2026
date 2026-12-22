import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something drifted off course. Please reload to reconnect safely.';
      if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'Access was paused while checking your session permissions. Please sign in again.';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'Daily database quota has been reached. Quota resets automatically at midnight Pacific.';
      }

      return (
        <div className="min-h-screen ocean-bg flex items-center justify-center p-6">
          <div className="glass-panel-strong max-w-md w-full rounded-2xl p-6 text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-amber-300 mx-auto" />
            <h1 className="text-xl font-semibold text-white">We hit a rough wave</h1>
            <p className="text-sm text-sky-100/80 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-400 text-slate-950 font-semibold text-sm hover:bg-sky-300 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
