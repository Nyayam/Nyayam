import { createRoot } from 'react-dom/client';
import { useAnimate } from 'motion/react-mini';
function X(){ const [s,a]=useAnimate(); return <div ref={s} onClick={()=>a(s.current,{opacity:[0,1]},{duration:.2})}>hello</div>; }
createRoot(document.getElementById('root')).render(<X/>);
