import { Component } from "react";

// Shows a friendly message instead of a blank page if a screen crashes.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="w ctr">
        <div className="cd empty">
          <h2>Something went wrong</h2>
          <p className="mu">Please reload the page and try again.</p>
          <button className="b" type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}
