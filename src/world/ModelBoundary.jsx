import React from 'react'

// Si un recurso 3D falla al cargar/parsear (archivo ausente, FBX corrupto, etc.)
// mostramos su alternativa (`fallback`) en vez de romper toda la escena.
export class ModelBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    console.warn('Recurso 3D no disponible, se usa la alternativa:', err?.message || err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
