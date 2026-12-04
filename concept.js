// Compose a local concept sheet using the enquiry's projected map coordinates.
const siteConcept = (() => {
  const el = id => document.getElementById(id);
  const canvas = el('conceptSheet');
  const ctx = canvas.getContext('2d');
  let paths, brief, photo, revision = 0, drawn;

  function start(layers, details) {
    reset();
    brief = details;
    drawn = layers.length > 0;
    if (!drawn) {
      const points = Array.from({length: 48}, (_, i) => {
        const angle = 2 * Math.PI * i / 48;
        return {x: 2 * Math.cos(angle), y: Math.sin(angle)};
      });
      layers = [{closed: true, points}];
    }
    const bounds = {left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity};
    for (const layer of layers) for (const {x,y} of layer.points) {
      bounds.left = Math.min(bounds.left,x);
      bounds.right = Math.max(bounds.right,x);
      bounds.top = Math.min(bounds.top,y);
      bounds.bottom = Math.max(bounds.bottom,y);
    }
    const scale = Math.max(bounds.right-bounds.left, bounds.bottom-bounds.top, 0.001);
    paths = layers.map(layer => ({closed: layer.closed, points: layer.points.map(p => [
      (p.x - (bounds.left + bounds.right)/2)/scale,
      (p.y - (bounds.top + bounds.bottom)/2)/scale
    ])}));
  }

  function layout(cx, cy, size, flatten, colour) {
    ctx.strokeStyle = colour;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(4, size/45);
    for (const path of paths) {
      ctx.beginPath();
      path.points.forEach(([x,y], i) => {
        if (i) ctx.lineTo(cx+x*size, cy+y*size*flatten);
        else ctx.moveTo(cx+x*size, cy+y*size*flatten);
      });
      if (path.closed) ctx.closePath();
      if (path.closed && brief.build === 'Fill in') {
        ctx.fillStyle = 'rgba(164,205,70,.4)';
        ctx.fill();
      }
      ctx.stroke();
    }
  }

  function render() {
    if (!photo) return;
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const span = w/3, cropHeight = Math.min(h,span*.45);
    const left = ((el('heading').value/360*w-span/2) % w + w) % w;
    const first = Math.min(span,w-left);
    const top = (h-cropHeight)/2;
    ctx.fillStyle = '#f6f7ef';
    ctx.fillRect(0,0,1000,800);
    ctx.drawImage(photo,left,top,first,cropHeight,0,0,1000*first/span,450);
    if (first < span) ctx.drawImage(photo,0,top,span-first,cropHeight,1000*first/span,0,1000*(span-first)/span,450);
    layout(500,4.5*el('placement').value,10*el('footprint').value,.26,'#d9ff5b');
    layout(165,620,220,1,'#284539');
    ctx.fillStyle = '#16271d';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Pump track concept',325,515);
    ctx.font = '23px sans-serif';
    const lines = [brief.address || 'Site location to confirm', brief.build+' · '+brief.surface,
      brief.area ? brief.area+' m² surfaced' : 'Area to confirm',brief.estimate || 'Estimate to confirm'];
    lines.forEach((line,i) => ctx.fillText(line,325,565+i*39,644));
    ctx.font = '19px sans-serif';
    ctx.fillText(drawn ? 'Planner layout · north up' : 'Illustrative loop',38,762);
    ctx.fillText('Indicative placement · verify dimensions on site',325,762);
  }

  el('panorama').onchange = async event => {
    const current = ++revision;
    const file = event.target.files[0];
    photo = null;
    el('conceptTools').hidden = true;
    el('photoStatus').textContent = '';
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 32*1024*1024) {
      el('photoStatus').textContent = 'Choose a JPEG, PNG or WebP under 32 MB.';
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (current !== revision) return;
      if (img.width < 1.8*img.height) throw new Error();
      photo = img;
      render();
      el('conceptTools').hidden = false;
      el('photoStatus').textContent = drawn ? 'Your planner drawing is ready to position.' : 'No map drawing supplied. Position the illustrative loop below.';
    } catch {
      if (current === revision) el('photoStatus').textContent = 'Choose a readable, wide panorama. A 2:1 equirectangular export works best.';
    } finally { URL.revokeObjectURL(url); }
  };
  for (const id of ['heading','footprint','placement']) el(id).oninput = render;
  el('saveConcept').onclick = () => {
    canvas.toBlob(blob => {
      if (!blob) return;
      const link = document.createElement('a');
      link.download = 'flowline-site-concept.png';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href),10000);
    });
  };
  function reset() {
    revision++;
    photo = null;
    el('panorama').value = '';
    el('photoStatus').textContent = '';
    el('conceptTools').hidden = true;
    for (const id of ['heading','footprint','placement']) el(id).value = el(id).defaultValue;
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  return {start, reset};
})();
