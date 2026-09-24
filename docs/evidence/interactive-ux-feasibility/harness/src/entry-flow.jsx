import { createRoot } from 'react-dom/client';
import './index.css';
import { JourneyApp, lazyGraph } from './JourneyApp.jsx';
import { journey10, journey15 } from './journey.js';
import { cssA } from './adapter-css.jsx';
const off = new URLSearchParams(location.search).get('motion') === 'off';
if (off) document.documentElement.dataset.motion = 'off';
const Graph = lazyGraph();
createRoot(document.getElementById('root')).render(<JourneyApp A={cssA} journey={journey10} graph={Graph} />);
