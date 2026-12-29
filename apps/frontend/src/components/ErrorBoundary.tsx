import React from "react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected client rendering error.",
    };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("[ErrorBoundary] Caught runtime exception:", error, info.componentStack);
  }

  private readonly handleRecover = (): void => {
    try {
      localStorage.removeItem("opeyemi_3d_persona");
    } catch {
      // Ignore
    }
    this.setState({ hasError: false, errorMessage: "" });
    window.location.href = "/";
  };

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main className="fatal-recovery-shell" role="alert">
          <div className="fatal-recovery-card">
            <span className="fatal-badge">SYSTEM RECOVERY BOUNDARY</span>
            <h1>The 3D workspace encountered an unexpected fault.</h1>
            <p>{this.state.errorMessage}</p>
            <div className="fatal-actions">
              <button type="button" className="primary-action-btn" onClick={this.handleRecover}>
                Reset Workspace &amp; Reload
              </button>
              <a href="mailto:ogunshinaopeyemi07@gmail.com" className="secondary-action-btn">
                Email Opeyemi Directly
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
