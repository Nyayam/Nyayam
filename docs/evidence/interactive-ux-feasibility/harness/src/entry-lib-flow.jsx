import { createRoot } from 'react-dom/client';
import { ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
createRoot(document.getElementById('root')).render(<div style={{height:300}}><ReactFlow nodes={[{id:'a',position:{x:0,y:0},data:{label:'a'}}]} edges={[]} /></div>);
