'use client';

import { Component, type ReactNode } from 'react';

/** Around what every page has beside its own content. When some of that stops, the page goes on without it: error.tsx covers only the page. */
export class Extras extends Component<{ children: ReactNode }, { off: boolean }> {
  state = { off: false };
  static getDerivedStateFromError = () => ({ off: true });
  render() { return this.state.off ? null : this.props.children; }
}
