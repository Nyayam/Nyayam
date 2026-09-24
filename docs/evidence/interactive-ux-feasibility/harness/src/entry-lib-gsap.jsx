import { createRoot } from 'react-dom/client';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);
function X(){ const r=useRef(null); useGSAP(()=>{gsap.from(r.current,{opacity:0}); Flip.getState(r.current); ScrollTrigger.create({trigger:r.current});}); return <div ref={r}>hello</div>; }
createRoot(document.getElementById('root')).render(<X/>);
