import { createRoot } from 'react-dom/client'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/oswald/latin-600.css'
import '@fontsource/oswald/latin-700.css'
import '@fontsource/outfit/latin-700.css'
import './styles.css'
import './cursors.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)
