// Throwaway test page: the New meal screen before and after the fix, with no sign-in.
import React, { useEffect, useState } from 'react';
import Old from './components/LabOldAddMeal.jsx';
import New from './components/PWAddMeal.jsx';

export default function Lab() {
  const which = window.location.pathname.split('/')[2];
  const [log, setLog] = useState([]);
  const [hit, setHit] = useState('');
  const add = (m) => setLog((l) => [...l, m]);
  useEffect(() => {
    const orig = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      add(`${this.hasAttribute('capture') ? 'camera' : 'library'} input opened`);
      if (which === 'blocked' && this.hasAttribute('capture')) {
        setTimeout(() => this.dispatchEvent(new Event('cancel', { bubbles: true })), 30);
        return undefined;
      }
      return orig.call(this);
    };
    document.addEventListener('pointerdown', (e) => add(`tap landed on <${e.target.tagName.toLowerCase()}>`), true);
    document.addEventListener('cancel', (e) => add(`cancel on ${e.target.tagName}`), true);
    const b = document.querySelector('[aria-label="Take photo"]').getBoundingClientRect();
    const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    setHit(`${el.tagName.toLowerCase()} (inside the button: ${!!el.closest('[aria-label="Take photo"]')})`);
    return () => { HTMLInputElement.prototype.click = orig; };
  }, []);
  const Screen = which === 'before' ? Old : New;
  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <div style={{ width: window.innerWidth < 500 ? '100%' : 480, height: '100vh', overflow: 'auto' }}>
        <Screen onClose={() => add('closed')} onAnalyzed={() => add('analysed')} />
      </div>
      <div data-testid="log" style={{ fontSize: 14, padding: 12, display: window.innerWidth < 500 ? 'none' : 'block' }}>
        <p>version: {which}</p><p>centre of the button is: {hit}</p>
        {log.map((l, i) => <p key={i}>{i + 1}. {l}</p>)}
      </div>
    </div>
  );
}
