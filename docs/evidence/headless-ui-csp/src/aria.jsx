import { createRoot } from 'react-dom/client';
import { Button, DialogTrigger, Modal, Dialog, Heading } from 'react-aria-components';
function App() { return <DialogTrigger><Button data-testid="open">Open citation</Button><Modal><Dialog aria-label="Citation"><Heading slot="title">Citation</Heading><Button slot="close" data-testid="close">Close</Button></Dialog></Modal></DialogTrigger>; }
createRoot(document.getElementById('root')).render(<App />);
