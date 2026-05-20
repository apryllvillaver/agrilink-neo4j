import { Link } from 'react-router-dom';
import { GitBranch, PackageSearch, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function BuyerDashboard() {
  const { user } = useAuth();
  return (
    <section className="page-section">
      <div className="buyer-hero">
        <div>
          <p className="eyebrow">Market / Buyer Portal</p>
          <h2>Hello, {user?.marketName || user?.name}</h2>
          <p>Browse available crops, find connected farmers and farms, then submit supply requests to the agriculture officer.</p>
          <div className="hero-actions small-gap">
            <Link className="primary-btn big" to="/buyer/browse"><Sprout size={18}/> Browse Crops</Link>
            <Link className="ghost-btn big" to="/buyer/requests"><PackageSearch size={18}/> My Requests</Link>
          </div>
        </div>
        <div className="buyer-card"><GitBranch size={42}/><h3>Graph-powered request flow</h3><p>Buyer → Request → Crop → Farmer → Farm → Market</p></div>
      </div>
    </section>
  );
}
