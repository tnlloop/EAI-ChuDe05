import config from '../config.js';

export default function Header() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <span className="brand">{config.title}</span>
        <span className="tagline">{config.tagline}</span>
      </div>
    </header>
  );
}
