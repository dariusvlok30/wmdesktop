import { Component, type ReactNode } from "react";

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex items-center justify-center h-full p-8">
          <div className="max-w-xl w-full bg-red-500/10 border border-red-500/30 rounded-xl p-6 space-y-3">
            <p className="text-[14px] font-semibold text-red-400">App Error</p>
            <p className="text-[13px] text-[#aaa] font-mono break-all">{this.state.error.message}</p>
            <pre className="text-[11px] text-[#666] overflow-auto max-h-48">{this.state.error.stack}</pre>
            <button
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 bg-white text-black text-[13px] font-medium rounded-md"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
