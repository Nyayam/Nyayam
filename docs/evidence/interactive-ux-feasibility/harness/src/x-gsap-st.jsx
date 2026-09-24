import { createRoot } from 'react-dom/client';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
function X(){ const r=useRef(null); return <div ref={r} onClick={()=>ScrollTrigger.create({trigger:r.current})}>hello</div>; }
createRoot(document.getElementById('root')).render(<X/>);
