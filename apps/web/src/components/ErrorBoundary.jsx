import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('TrailAtlas UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-shell">
          <div className="container section">
            <div className="not-found">
              <h1>We hit an unexpected error.</h1>
              <p>Reload the page to get back on the path. If it keeps happening, try clearing your session.</p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                  Reload page
                </button>
                <a className="btn btn-outline" href="/">
                  Back to home
                </a>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
