import { createRoot } from 'react-dom/client';
import { LazyMotion, domAnimation, m, AnimatePresence } from 'motion/react';
createRoot(document.getElementById('root')).render(<LazyMotion features={domAnimation} strict><AnimatePresence><m.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>hello</m.div></AnimatePresence></LazyMotion>);
