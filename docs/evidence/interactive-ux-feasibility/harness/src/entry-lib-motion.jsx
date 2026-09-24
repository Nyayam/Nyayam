import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
createRoot(document.getElementById('root')).render(<MotionConfig reducedMotion='user'><AnimatePresence><motion.div layout initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>hello</motion.div></AnimatePresence></MotionConfig>);
