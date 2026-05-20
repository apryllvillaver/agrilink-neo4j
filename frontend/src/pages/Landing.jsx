import { Link } from 'react-router-dom';
import { ArrowRight, GitBranch, Leaf, ShoppingBasket, Sprout } from 'lucide-react';

export default function Landing() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="brand-inline"><Leaf /> <span>AgriLink</span></div>
        <Link className="primary-btn" to="/login">Open System</Link>
      </header>
      <main className="hero-grid">
        <section className="hero-copy">
          <p className="eyebrow">Neo4j graph database case study</p>
          <h1>Farm-to-market supply requests made connected and visible.</h1>
          <p>AgriLink helps agriculture officers manage farmers, farms, crops, markets, supply requests, and transactions through a graph-based web system.</p>
          <div className="hero-actions">
            <Link className="primary-btn big" to="/login">Login now <ArrowRight size={18} /></Link>
            <span>Admin: admin / admin123<br />Buyer: market / market123</span>
          </div>
        </section>
        <section className="hero-card">
          <div className="mini-node farmer"><Sprout /> Farmer</div>
          <div className="mini-line" />
          <div className="mini-node crop"><Leaf /> Crop</div>
          <div className="mini-line" />
          <div className="mini-node market"><ShoppingBasket /> Market Request</div>
          <div className="mini-line" />
          <div className="mini-node graph"><GitBranch /> Neo4j Graph</div>
        </section>
      </main>
    </div>
  );
}
