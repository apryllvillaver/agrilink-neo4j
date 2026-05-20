import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link2, Plus, Trash2 } from 'lucide-react';
import api from '../utils/api';
import EntityManager from '../components/EntityManager';

export default function Farms() {
  const [farmers, setFarmers] = useState([]);
  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [selectedFarm, setSelectedFarm] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [linked, setLinked] = useState([]);

  async function loadOptions() {
    try {
      const [farmersRes, farmsRes, cropsRes] = await Promise.all([api.get('/entities/Farmer'), api.get('/farms'), api.get('/entities/Crop')]);
      setFarmers(farmersRes.data);
      setFarms(farmsRes.data);
      setCrops(cropsRes.data);
    } catch (error) { toast.error(error.message); }
  }

  async function loadLinked(farmId) {
    setSelectedFarm(farmId);
    if (!farmId) return setLinked([]);
    try { const { data } = await api.get(`/farms/${farmId}/crops`); setLinked(data); } catch (e) { toast.error(e.message); }
  }

  async function linkCrop() {
    if (!selectedFarm || !selectedCrop) return toast.error('Choose a farm and crop first.');
    try { await api.post(`/farms/${selectedFarm}/crops/${selectedCrop}`); toast.success('Crop linked to farm.'); loadLinked(selectedFarm); } catch (e) { toast.error(e.message); }
  }

  async function unlinkCrop(cropId) {
    try { await api.delete(`/farms/${selectedFarm}/crops/${cropId}`); toast.success('Crop unlinked from farm.'); loadLinked(selectedFarm); } catch (e) { toast.error(e.message); }
  }

  useEffect(() => { loadOptions(); }, []);

  return (
    <>
      <EntityManager
        title="Farms"
        subtitle="Manage farm locations and connect them to their owners."
        endpoint="/farms"
        searchPlaceholder="Search farms by name, owner, or location..."
        fields={[{name:'name',label:'Farm Name',required:true},{name:'location',label:'Location'},{name:'size',label:'Size'},{name:'soilType',label:'Soil Type'},{name:'farmerId',label:'Owner Farmer',type:'select',options:farmers.map(f=>({value:f.id,label:f.name}))}]}
        columns={[{key:'name',label:'Farm'},{key:'ownerName',label:'Owner'},{key:'location',label:'Location'},{key:'size',label:'Size'},{key:'soilType',label:'Soil'}]}
      />

      <section className="page-section compact-section">
        <div className="section-head"><div><h2><Link2 size={20}/> Link Farm to Crops</h2><p>Add and assign farms that produces a specific crop.</p></div></div>
        <div className="link-panel">
          <select value={selectedFarm} onChange={(e) => loadLinked(e.target.value)}><option value="">Select farm</option>{farms.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          <select value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value)}><option value="">Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <button className="primary-btn" onClick={linkCrop}><Plus size={16}/> Link Crop</button>
        </div>
        <div className="chip-list">{linked.length === 0 ? <span className="muted">No crops linked yet.</span> : linked.map(c => <span className="data-chip" key={c.id}>{c.name}<button onClick={() => unlinkCrop(c.id)}><Trash2 size={13}/></button></span>)}</div>
      </section>
    </>
  );
}
