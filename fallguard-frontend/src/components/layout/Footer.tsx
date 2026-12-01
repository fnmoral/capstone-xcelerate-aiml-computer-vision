import { env } from '../../config/env';
import { PoweredBy } from '../ui/Brand';
import './Footer.css';

export function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <span>FallGuard Vision · Fanshawe College · AIM1 F26 Capstone Project</span>
      <span className="footer__meta">Prototype v{env.appVersion} · For demo purposes only</span>
      <PoweredBy className="footer__powered" />
    </footer>
  );
}
