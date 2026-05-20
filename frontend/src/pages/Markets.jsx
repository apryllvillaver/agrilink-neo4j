import EntityManager from '../components/EntityManager';
export default function Markets() {
  return <EntityManager title="Markets" subtitle="Manage markets, cooperatives, and institutional buyers." endpoint="/entities/Market" searchPlaceholder="Search markets by name, type, or location..." fields={[{name:'name',label:'Market / Buyer Name',required:true},{name:'type',label:'Type'},{name:'location',label:'Location'},{name:'contact',label:'Contact'}]} columns={[{key:'name',label:'Name'},{key:'type',label:'Type'},{key:'location',label:'Location'},{key:'contact',label:'Contact'}]} />;
}
