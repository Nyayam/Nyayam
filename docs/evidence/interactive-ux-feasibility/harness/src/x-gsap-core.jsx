import { createRoot } from 'react-dom/client';
import { useRef } from 'react';
import gsap from 'gsap';
function X(){ const r=useRef(null); return <div ref={r} onClick={()=>gsap.to(r.current,{opacity:0})}>hello</div>; }
createRoot(document.getElementById('root')).render(<X/>);
