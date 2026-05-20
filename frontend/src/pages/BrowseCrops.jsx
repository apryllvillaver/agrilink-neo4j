import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PackagePlus, Search } from 'lucide-react';
import api from '../utils/api';
import Modal from '../components/Modal';

export default function BrowseCrops() {
  const [crops, setCrops] = useState([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ quantity: '', unit: 'kg', farmerId: '', note: '' });

  async function load() {
    try { const { data } = await api.get('/crops/available', { params: { q: query } }); setCrops(data); } catch(e) { toast.error(e.message); }
  }
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [query]);

  function requestCrop(crop) { setSelected(crop); setForm({ quantity: '', unit: crop.unit || 'kg', farmerId: '', note: '' }); setOpen(true); }
  async function submit(e) {
    e.preventDefault();
    try { await api.post('/requests', { ...form, cropId: selected.id }); toast.success('Supply request submitted.'); setOpen(false); } catch(e) { toast.error(e.message); }
  }

  return (
    <section className="page-section">
      <div className="section-head"><div><h2>Browse Available Crops</h2><p>Search crops and request supply from connected farms.</p></div></div>
      <div className="search-box"><Search size={18}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search rice, tomato, vegetable, grain..." /></div>
      <div className="crop-card-grid">
        {crops.map(crop => <article className="crop-card" key={crop.id}>
          <div className="crop-badge">{crop.category}</div><h3>{crop.name}</h3><p>{crop.description || 'No description provided.'}</p>
          <div className="producer-list"><strong>Available producers</strong>{crop.producers.length === 0 ? <span>No farms linked yet.</span> : crop.producers.map((p,i)=><span key={i}>{p.farmerName} · {p.farmName} · {p.location}</span>)}</div>
          <button className="primary-btn full" onClick={() => requestCrop(crop)}><PackagePlus size={17}/> Request Supply</button>
        </article>)}
      </div>
      <Modal open={open} title={`Request ${selected?.name || 'Crop'}`} onClose={()=>setOpen(false)}>
        <form className="form-grid" onSubmit={submit}>
          <label><span>Quantity</span><input required type="number" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
          <label><span>Unit</span><input value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}/></label>
          <label><span>Preferred Farmer</span><select value={form.farmerId} onChange={e=>setForm({...form,farmerId:e.target.value})}><option value="">Any available farmer</option>{selected?.producers?.filter(p=>p.farmerId).map((p,i)=><option key={i} value={p.farmerId}>{p.farmerName} - {p.farmName}</option>)}</select></label>
          <label><span>Request Note</span><textarea value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Example: Needed for weekend market supply." /></label>
          <div className="form-actions"><button type="button" className="ghost-btn" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-btn">Submit Request</button></div>
        </form>
      </Modal>
    </section>
  );
}
