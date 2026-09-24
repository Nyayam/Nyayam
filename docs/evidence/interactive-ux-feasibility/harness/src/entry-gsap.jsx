import { createRoot } from 'react-dom/client';
import './index.css';
import { JourneyApp, lazyGraph } from './JourneyApp.jsx';
import { journey10, journey15 } from './journey.js';
import { cssA } from './adapter-css.jsx';
const off = new URLSearchParams(location.search).get('motion') === 'off';
if (off) document.documentElement.dataset.motion = 'off';
import { gsapA } from './adapter-gsap.jsx';
createRoot(document.getElementById('root')).render(<JourneyApp A={off ? cssA : gsapA} journey={journey10} />);
