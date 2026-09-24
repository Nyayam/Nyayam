// DISPOSABLE BENCHMARK PROTOTYPE — React Flow journey map (secondary view).
import { ReactFlow, Handle, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useMemo } from 'react';
import { OPTS } from './JourneyApp.jsx';

function StepNode({ data }) {
  return <div className={`w-56 rounded-lg border bg-white p-2 text-xs shadow ${data.current ? 'border-blue-700 ring-4 ring-blue-200' : 'border-slate-300'} ${data.dimmed ? 'opacity-50' : ''}`}>
    <Handle type="target" position={Position.Top} /><b>{data.n}. {data.title}</b>
    <div className="text-slate-600">{data.current ? 'You are here' : data.state}</div><Handle type="source" position={Position.Bottom} /></div>;
}
const nodeTypes = { step: StepNode };

export default function FlowGraph({ steps, current, onPick }) {
  const { nodes, edges } = useMemo(() => {
    let y = 0; const nodes = []; const edges = []; let prev = null; let decision = null;
    const bStep = steps.find(t => t.branch === 'b');
    steps.forEach((s, i) => {
      const x = s.branch === 'a' ? -140 : s.branch === 'b' ? 160 : 0;
      if (s.branch !== 'b') y += 110;
      nodes.push({ id: s.id, type: 'step', position: { x, y }, ariaLabel: `Step ${i + 1}: ${s.title}${s.id === current ? ', you are here' : ''}`,
        data: { n: i + 1, title: s.title, current: s.id === current, dimmed: s.dimmed, state: s.applicability === 'already_done' ? 'Already done' : '' } });
      if (s.kind === 'decide') decision = s;
      if (s.branch && decision) edges.push({ id: `e-${decision.id}-${s.id}`, source: decision.id, target: s.id, label: decision.next.find(n => n.id === s.id)?.label, animated: s.id === current });
      else if (prev) edges.push({ id: `e-${prev.id}-${s.id}`, source: prev.id, target: s.id });
      if (s.branch === 'a' && bStep) edges.push({ id: `e-${s.id}-b`, source: s.id, target: bStep.id, label: 'If not settled' });
      if (!s.branch || s.branch === 'b') prev = s;
    });
    return { nodes, edges };
  }, [steps, current]);
  const graph = (
    <div style={{ height: 460 }} className="rounded border bg-white" data-testid="graph">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView minZoom={0.3} maxZoom={1.5}
        nodesDraggable={false} nodesConnectable={false} nodesFocusable={OPTS.graphAria === 'native'} edgesFocusable={false}
        onInit={() => { window.__graphReady = performance.now(); }}
        onNodeClick={(_, n) => onPick(n.id)} />
    </div>);
  return OPTS.graphAria === 'hidden'
    ? <div aria-hidden="true">{graph}</div>
    : <section aria-label="Journey map (the list below has the same information)">{graph}</section>;
}
