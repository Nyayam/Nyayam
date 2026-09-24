import { createRoot } from 'react-dom/client';
import { useRef } from 'react';
function X(){ const r=useRef(null); return <div ref={r}>hello</div>; }
createRoot(document.getElementById('root')).render(<X/>);
