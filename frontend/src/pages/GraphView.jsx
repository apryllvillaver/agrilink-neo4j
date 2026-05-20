import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';

function labelFor(node) { return node.name || node.title || node.status || node.labels?.[0] || 'Node'; }
function colorFor(label) { return { Farmer:'#3f8f4f', Farm:'#7fb069', Crop:'#2f9e44', Market:'#0f766e', SupplyRequest:'#d97706', Transaction:'#4f46e5' }[label] || '#64748b'; }

export default function GraphView() {
  const [graph, setGraph] = useState({ nodes: [], links: [] });
  useEffect(() => { api.get('/graph').then(({data})=>setGraph(data)).catch(e=>toast.error(e.message)); }, []);
  const layout = useMemo(() => {
    const cx = 450, cy = 300, radius = 230;
    return graph.nodes.map((n, i) => ({ ...n, x: cx + Math.cos((i / Math.max(graph.nodes.length,1)) * Math.PI * 2) * radius, y: cy + Math.sin((i / Math.max(graph.nodes.length,1)) * Math.PI * 2) * radius }));
  }, [graph.nodes]);
  const nodeMap = Object.fromEntries(layout.map(n => [n.id, n]));

  return (
    <section className="page-section">
      <div className="section-head"><div><h2>Graph View</h2><p>Visual representation of Neo4j nodes and relationships.</p></div></div>
      <div className="graph-card">
        <svg viewBox="0 0 900 600" role="img" aria-label="AgriLink graph visualization">
          {graph.links.map((l) => { const s=nodeMap[l.source], t=nodeMap[l.target]; if(!s||!t) return null; const mx=(s.x+t.x)/2, my=(s.y+t.y)/2; return <g key={l.id}><line x1={s.x} y1={s.y} x2={t.x} y2={t.y} className="edge"/><text x={mx} y={my} className="edge-label">{l.type}</text></g>; })}
          {layout.map((n) => <g key={n.id} className="graph-node"><circle cx={n.x} cy={n.y} r="28" fill={colorFor(n.labels?.[0])}/><text x={n.x} y={n.y+45} textAnchor="middle">{labelFor(n).slice(0,22)}</text><text x={n.x} y={n.y+61} textAnchor="middle" className="node-type">{n.labels?.[0]}</text></g>)}
        </svg>
      </div>
    </section>
  );
}
