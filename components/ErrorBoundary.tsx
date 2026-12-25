'use client';

import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="page py-16">
            <h1 className="page-title">This page failed to load</h1>
            <p className="mt-4 max-w-xl text-readable text-ink-400">{this.state.error?.message}</p>
            <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6">
              Reload the page
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
