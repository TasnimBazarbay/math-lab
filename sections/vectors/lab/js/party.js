// A small burst of coloured solids-like confetti over an element.
const C = ['#1f61ec', '#92d9e2', '#ffc94d', '#e8609a', '#0c4c6e'];
export function party(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !el?.animate) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = Math.min(innerHeight - 80, Math.max(120, r.top + r.height / 2));
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('span'), a = Math.random() * 6.28, d = 90 + Math.random() * 190, z = 7 + Math.random() * 9;
    s.style.cssText = `position:fixed;z-index:300;pointer-events:none;left:${x}px;top:${y}px;width:${z}px;height:${z}px;background:${C[i % 5]};${i % 3 === 0 ? 'border-radius:50%' : i % 3 === 1 ? 'clip-path:polygon(50% 0,100% 100%,0 100%)' : ''}`;
    document.body.append(s);
    s.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 60}px) rotate(${a * 90}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(a) * d * 1.1}px,${Math.sin(a) * d + 130}px) rotate(${a * 200}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
