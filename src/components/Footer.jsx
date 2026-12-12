import { Link } from 'react-router-dom';
import { Logo, Reveal } from './ui.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Reveal className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand"><Logo size={18} /> <span>OneSafe</span></Link>
            <p>A centralised emergency and public safety platform connecting citizens to help, information, and each other.</p>
          </div>
          <div><h4>Platform</h4><Link to="/sos">SOS assistance</Link><Link to="/report">Report incident</Link><Link to="/alerts">Safety alerts</Link><Link to="/resources">Resources</Link></div>
          <div><h4>Project</h4><Link to="/about">About</Link><Link to="/about#contact">Contact</Link><Link to="/about#tech">Tech stack</Link></div>
          <div><h4>Emergency</h4><a href="tel:100" className="mono">Police 100</a><a href="tel:102" className="mono">Ambulance 102</a><a href="tel:101" className="mono">Fire 101</a></div>
        </div>
        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} OneSafe. Academic project for FEE.</span>
          <span>Your safety, anytime, anywhere.</span>
        </div>
      </Reveal>
    </footer>
  );
}
