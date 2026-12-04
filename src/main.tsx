import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Шрифты лежат в приложении, чтобы всё работало без интернета на площадке
import App from './App'
import '@fontsource/onest/400.css'
import '@fontsource/onest/600.css'
import '@fontsource/unbounded/700.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
