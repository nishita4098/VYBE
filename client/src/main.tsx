import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/unbounded/600.css';
import '@fontsource/unbounded/800.css';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
