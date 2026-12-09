import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.js'
import { DisplayModeProvider } from './displayMode.js'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* Parity/Power display-mode switch (PARITY.md): default parity — power
        surfaces render only when the user flips the header toggle. */}
    <DisplayModeProvider>
      <App />
    </DisplayModeProvider>
  </React.StrictMode>,
)
