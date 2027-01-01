import * as d3 from 'd3';
import type { Feature, FeatureCollection } from 'geojson';

type View = { city: string; transform: d3.ZoomTransform; area: string; width:number };
const views = new Map<string, View>();
const areaName = ({properties: p}: Feature): string => p?.boroname ??
  p?.community.toLowerCase().replace(/\b\w/g, (c:string) => c.toUpperCase()).replace('Ohare', 'O’Hare');

export function navigation(svg: d3.Selection<SVGSVGElement,unknown,HTMLElement,unknown>,
  boundaries: FeatureCollection, projection: d3.GeoProjection, city: string, dismiss: () => void) {
  const node = svg.node()!;
  const {width:w, height:h} = node.viewBox.baseVal;
  const key = node.id;
  const old = views.get(key);
  const view = old?.city === city && old.width === w ? old : {city, width:w, transform:d3.zoomIdentity, area:''};
  views.set(key, view);
  const areas = boundaries.features.slice().sort((a,b)=>areaName(a).localeCompare(areaName(b)));
  const path = d3.geoPath(projection);
  const world = svg.append('g');
  world.append('g').selectAll('path').data(areas).join('path')
    .attr('d',path).attr('class','district');
  const marks = world.append('g');
  const outline = world.append('path').attr('class','selected-area');
  const labels = svg.append('g').attr('class','place-labels').attr('aria-hidden','true');
  const places = areas.map(area=>({name:areaName(area), xy:path.centroid(area), size:path.area(area)}))
    .sort((a,b)=>b.size-a.size);

  const bar = document.createElement('div');
  bar.className = 'map-tools';
  const unit = city === 'Chicago' ? 'community area' : 'borough';
  bar.innerHTML = `<select aria-label="Zoom to ${unit}"></select>
    <button aria-label="Zoom out">−</button><output></output><button aria-label="Zoom in">+</button>
    <button>Reset</button>`;
  node.parentElement!.querySelector('.map-tools')?.remove();
  node.before(bar);
  const select = bar.querySelector('select')!;
  select.add(new Option(`All ${unit}s`, ''));
  areas.forEach(area=>select.add(new Option(areaName(area))));
  select.value = view.area;
  const [minus, plus, reset] = Array.from(bar.querySelectorAll('button'));
  const level = bar.querySelector('output')!;
  function visibleMarks() {
    const {x,y,k} = view.transform;
    for (const layer of ['tract','library','cell']) {
      let first: SVGGraphicsElement | undefined;
      let active = false;
      for (const mark of Array.from(node.querySelectorAll<SVGGraphicsElement>('.'+layer))) {
        const box = mark.getBBox();
        const cx = x+k*(box.x+box.width/2), cy = y+k*(box.y+box.height/2);
        const inside = cx>=0 && cy>=0 && cx<=w && cy<=h;
        mark.toggleAttribute('data-offscreen', !inside);
        if (!inside) mark.setAttribute('tabindex','-1');
        else {
          first ??= mark;
          active ||= mark.tabIndex === 0;
        }
      }
      if (!active) first?.setAttribute('tabindex','0');
    }
  }
  const zoom = d3.zoom<SVGSVGElement,unknown>().scaleExtent([1,16])
    .translateExtent([[0,0],[w,h]])
    .filter(event=>!event.button && (event.type !== 'wheel' || event.ctrlKey || event.metaKey))
    .on('start',dismiss).on('end',visibleMarks)
    .on('zoom', ({transform:t}:d3.D3ZoomEvent<SVGSVGElement,unknown>)=>{
      view.transform = t;
      svg.style('touch-action', t.k>1 ? 'none' : 'pan-y');
      world.attr('transform',t.toString()).style('--inverse',1/t.k);
      level.value = Number(t.k.toFixed(1))+'×';
      minus.disabled = t.k <= 1;
      plus.disabled = t.k >= 16;
      if (t.k === 1) select.value = view.area = '';
      const selected = areas.find(a=>areaName(a)===view.area);
      outline.attr('d',selected ? path(selected) : null);
      const visible: {name:string; x:number; y:number; half:number}[] = [];
      const scale = w / node.clientWidth;
      for (const place of places) {
        const [x,y] = t.apply(place.xy);
        const half = (place.name.length*3.6+6)*scale;
        if (city==='Chicago' && t.k<2 && place.name!==view.area) continue;
        if (x<half || x>w-half || y<12*scale || y>h-12*scale) continue;
        if (visible.some(p=>Math.abs(x-p.x)<half+p.half && Math.abs(y-p.y)<26*scale)) continue;
        visible.push({name:place.name,x,y,half});
      }
      labels.selectAll('text').data(visible,d=> (d as {name:string}).name).join('text')
        .attr('x',d=>d.x).attr('y',d=>d.y).style('font-size',12*scale+'px').text(d=>d.name);
    });
  const fit = () => {
    const area = areas.find(a=>areaName(a)===view.area);
    if (!area) return svg.call(zoom.transform,d3.zoomIdentity);
    const [[x,y],[right,bottom]] = path.bounds(area);
    const k = Math.min(16,.87*Math.min(w/(right-x),h/(bottom-y)));
    const center = (length:number,mid:number) => Math.min(0,Math.max(length*(1-k),length/2-k*mid));
    svg.call(zoom.transform,d3.zoomIdentity.translate(center(w,(x+right)/2),center(h,(y+bottom)/2)).scale(k));
  };
  select.onchange = () => {view.area=select.value; fit();};
  minus.onclick = () => svg.call(zoom.scaleBy,.5);
  plus.onclick = () => svg.call(zoom.scaleBy,2);
  reset.onclick = () => {view.area=''; fit();};
  svg.call(zoom);
  return {marks, restore: () => svg.call(zoom.transform,view.transform)};

}
