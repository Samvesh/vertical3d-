import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; modelUrl: string }
type State = { failed: boolean }

export class ViewerErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }
  static getDerivedStateFromError(): State { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('3D viewer failed to load', error, info) }
  componentDidUpdate(previous: Props) { if (previous.modelUrl !== this.props.modelUrl && this.state.failed) this.setState({ failed: false }) }
  render() { return this.state.failed ? <div className="viewer-error"><strong>3D model unavailable</strong><span>This deployment is missing the selected model asset.</span><code>{this.props.modelUrl}</code></div> : this.props.children }
}
