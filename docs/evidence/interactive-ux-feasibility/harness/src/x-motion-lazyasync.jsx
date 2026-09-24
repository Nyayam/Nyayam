import { createRoot } from 'react-dom/client';
import { LazyMotion, m } from 'motion/react';
const load = () => import('./x-features.js').then(r => r.default);
createRoot(document.getElementById('root')).render(<LazyMotion features={load} strict><m.div initial={{opacity:0}} animate={{opacity:1}}>hello</m.div></LazyMotion>);
