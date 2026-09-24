import { createRoot } from 'react-dom/client';
import { Dialog } from 'radix-ui';
function App() { return <Dialog.Root><Dialog.Trigger data-testid="open">Open citation</Dialog.Trigger><Dialog.Portal><Dialog.Overlay /><Dialog.Content aria-describedby={undefined}><Dialog.Title>Citation</Dialog.Title><Dialog.Close data-testid="close">Close</Dialog.Close></Dialog.Content></Dialog.Portal></Dialog.Root>; }
createRoot(document.getElementById('root')).render(<App />);
