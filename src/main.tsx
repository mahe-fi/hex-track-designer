import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useEditor } from './state/editorStore'
import { browserStorage, restoreSaved, startAutosave } from './state/persistence'

// Bring back the last layout, then keep saving it as it changes.
const storage = browserStorage()
if (storage) {
  restoreSaved(storage, useEditor.getState())
  useEditor.getState().clearHistory() // restoring isn't something to undo
  startAutosave(useEditor, storage)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
