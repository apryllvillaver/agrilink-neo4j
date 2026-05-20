import EntityManager from '../components/EntityManager';
export default function Farmers() {
  return <EntityManager title="Farmers" subtitle="Manage local producers and farmer association records." endpoint="/entities/Farmer" searchPlaceholder="Search farmers by name, association, or location..." fields={[{name:'name',label:'Name',required:true},{name:'contact',label:'Contact'},{name:'association',label:'Association'},{name:'location',label:'Location'}]} columns={[{key:'name',label:'Name'},{key:'association',label:'Association'},{key:'location',label:'Location'},{key:'contact',label:'Contact'}]} />;
}
