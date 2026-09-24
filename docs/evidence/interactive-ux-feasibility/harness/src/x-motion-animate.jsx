import { createRoot } from 'react-dom/client';
import { useRef } from 'react';
import { animate } from 'motion';
function X(){ const r=useRef(null); return <div ref={r} onClick={()=>animate(r.current,{opacity:[0,1]})}>hello</div>; }
createRoot(document.getElementById('root')).render(<X/>);
