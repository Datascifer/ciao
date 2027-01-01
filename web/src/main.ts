import { navigation } from './navigation';
import * as d3 from 'd3';
import type { FeatureCollection } from 'geojson';
import './style.css';

type Point = [number, number];
type Row = {id:string; name:string; city:string; point:Point; population:number; nearest_km:number; nearest_library:string};
type Library = {id:string; name:string; city:string; point:Point};
type BlockCity = {total_population:number; qualifying_population:number[]; histogram_0_5km:number[]; populated_blocks:number};
type BlockTract = {population:number; farther_population:number[]};
type GridCell = {city:string; point:Point; population:number; farther_population:number[]};
type BlockSummary = {cities:Record<string,BlockCity>; tracts:Record<string,BlockTract>; grid:GridCell[]};
type Layers = {rows:Row[]; libraries:Library[]; nyc:FeatureCollection; chicago:FeatureCollection; blocks:BlockSummary};
const app = document.querySelector<HTMLDivElement>('#app')!;
const cities = ['New York City', 'Chicago'];
const thresholds = [0.6, 1.2, 2];
const fmt = d3.format('.1%');
const num = d3.format(',');

async function load(): Promise<Layers> {
  const files = ['results.json', 'libraries.json', 'nyc_boundaries.geojson', 'chicago_boundaries.geojson', 'block_summary.json'];
  const values = await Promise.all(files.map(async file => {
    const response = await fetch(`${import.meta.env.BASE_URL}data/${file}`);
    if (!response.ok) throw new Error(`Could not load ${file}`);
    return response.json();
  }));
  return {rows:values[0], libraries:values[1], nyc:values[2], chicago:values[3], blocks:values[4]};
}

function escapeHtml(value:string):string {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

load().then(layers => {
  app.innerHTML = `<header><div class="eyebrow">CIAO / PUBLIC DATA ATLAS</div><h1>How close is the nearest public library?</h1><p>Public-data proximity analysis for New York City and Chicago. Distances are straight-line estimates from 2020 Census reference points.</p></header><main><div class="controls"><nav aria-label="City selection"></nav><div class="threshold"><span>Distance cutoff</span><div role="group" aria-label="Distance cutoff"></div></div><div class="measure"><span>Measure</span><div role="group" aria-label="Measure"></div></div></div><section class="stats" aria-label="Summary"></section><p class="measure-note"></p><section class="panels"><div class="panel"><h2>Library proximity map</h2><p>Dots show tract-point distance; squares mark libraries. Hover or tap for details. Zoom and drag to explore. Tab and arrow keys move between marks.</p><svg id="map" role="group" aria-label="Map of tract reference points and public libraries"></svg><div class="map-key" aria-label="Distance bands and libraries"><span><i class="key-near"></i>≤0.6 km</span><span><i class="key-mid"></i>≤1.2 km</span><span><i class="key-far"></i>≤2.0 km</span><span><i class="key-out"></i>&gt;2.0 km</span><span><i class="key-library"></i>Library</span></div></div><div class="panel"><h2>Distance distribution</h2><p id="hist-note"></p><svg id="hist" role="img" aria-label="Histogram of library distance"></svg></div></section><section class="panel gap"><h2>Population gap map</h2><p id="gap-note"></p><svg id="gap-map" role="group" aria-label="Map of population in blocks beyond the selected distance cutoff"></svg><div class="gap-key" aria-label="Population circle sizes"><span><i class="bubble-one"></i>1,000</span><span><i class="bubble-five"></i>5,000</span><span><i class="bubble-ten"></i>10,000 people beyond cutoff</span></div></section><section class="panel details"><h2>Farthest tract reference points</h2><div id="table"></div></section><footer>Sources: NYC Facilities Database, Chicago Public Library locations, US Census 2020 PL and tract Gazetteer, city boundaries. Analysis: great-circle distance. <a href="${import.meta.env.BASE_URL}report.md">Methods and limitations</a></footer></main><div id="map-tooltip" role="tooltip" hidden></div>`;
  let selectedCity = cities[0];
  let threshold = 1.2;
  let measure: 'tracts' | 'population' = 'population';
  const nav = d3.select('nav');
  cities.forEach(city => nav.append('button').attr('type','button').text(city).on('click', () => {selectedCity=city; render();}));
  const cutoff = d3.select('.threshold div');
  thresholds.forEach(value => cutoff.append('button').attr('type','button').text(`${value.toFixed(1)} km`).on('click', () => {threshold=value; render();}));
  const measures = d3.select('.measure div');
  [{key:'population',label:'Block population'},{key:'tracts',label:'Tract points'}].forEach(option => measures.append('button').attr('type','button').attr('data-measure',option.key).text(option.label).on('click', () => {measure=option.key as 'tracts' | 'population'; render();}));

  const tooltip = document.querySelector<HTMLDivElement>('#map-tooltip')!;
  let pinned = false;
  const hideTooltip = () => {tooltip.hidden = true; pinned = false;};
  const placeTooltip = (event:Event) => {
    const target = event.currentTarget as SVGElement;
    const box = target.getBoundingClientRect();
    const x = event instanceof MouseEvent ? event.clientX : box.left + box.width / 2;
    const y = event instanceof MouseEvent ? event.clientY : box.top + box.height / 2;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    tooltip.style.left = `${Math.max(12, Math.min(x + 14, innerWidth - width - 12))}px`;
    tooltip.style.top = `${y + height + 18 < innerHeight ? y + 14 : Math.max(12, y - height - 14)}px`;
  };
  const showTooltip = (event:Event, title:string, rows:[string,string][]) => {
    const heading = document.createElement('strong');
    heading.textContent = title;
    const details = rows.map(([label,value]) => {
      const row = document.createElement('div');
      const key = document.createElement('span');
      key.textContent = label;
      const detail = document.createElement('b');
      detail.textContent = value;
      row.append(key, detail);
      return row;
    });
    tooltip.replaceChildren(heading, ...details);
    tooltip.hidden = false;
    placeTooltip(event);
  };
  function withTooltip<E extends SVGElement,D,P extends d3.BaseType>(
    marks:d3.Selection<E,D,P,unknown>, title:(datum:D)=>string, rows:(datum:D)=>[string,string][]
  ) {
    const activate = (node:E) => {
      node.parentElement?.querySelector('[tabindex="0"].'+node.getAttribute('class'))?.setAttribute('tabindex','-1');
      node.setAttribute('tabindex','0');
    };
    marks.attr('tabindex',(_,index)=>index===0 ? 0 : -1).attr('aria-label',datum=>`${title(datum)}. ${rows(datum).map(([key,value])=>`${key}: ${value}`).join('. ')}`)
      .on('pointerenter', (event:Event,datum) => {if (!pinned) showTooltip(event,title(datum),rows(datum));})
      .on('pointermove', (event:Event) => {if (!pinned) placeTooltip(event);})
      .on('pointerleave', () => {if (!pinned) tooltip.hidden = true;})
      .on('focus', (event:Event,datum) => {activate(event.currentTarget as E); pinned=false; showTooltip(event,title(datum),rows(datum));})
      .on('blur', () => {if (!pinned) tooltip.hidden = true;})
      .on('keydown', (event:Event) => {
        const key = (event as KeyboardEvent).key;
        if (!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(key)) return;
        const nodes = marks.nodes().filter(node=>!node.hasAttribute('data-offscreen'));
        const current = nodes.indexOf(event.currentTarget as E);
        const next = key === 'Home' ? 0 : key === 'End' ? nodes.length-1 : Math.max(0,Math.min(nodes.length-1,current+(key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1)));
        event.preventDefault();
        nodes[next]?.focus();
      })
      .on('click', (event:Event,datum) => {event.stopPropagation(); showTooltip(event,title(datum),rows(datum)); pinned = true;});
  }
  document.addEventListener('click', hideTooltip);
  document.addEventListener('keydown', event => {if (event.key === 'Escape') hideTooltip();});
  const compactMap = matchMedia('(max-width: 600px)');

  function render() {
    hideTooltip();
    const data = layers.rows.filter(row => row.city === selectedCity);
    const libraries = layers.libraries.filter(library => library.city === selectedCity);
    const boundaries = selectedCity === 'Chicago' ? layers.chicago : layers.nyc;
    nav.selectAll('button').classed('active', function() {return d3.select(this).text() === selectedCity;}).attr('aria-pressed',function() {return d3.select(this).text() === selectedCity;});
    cutoff.selectAll('button').classed('active', function() {return d3.select(this).text() === `${threshold.toFixed(1)} km`;}).attr('aria-pressed',function() {return d3.select(this).text() === `${threshold.toFixed(1)} km`;});
    measures.selectAll('button').classed('active', function() {return d3.select(this).attr('data-measure') === measure;}).attr('aria-pressed',function() {return d3.select(this).attr('data-measure') === measure;});
    const index = thresholds.indexOf(threshold);
    const cityBlocks = layers.blocks.cities[selectedCity];
    const total = measure === 'population' ? cityBlocks.total_population : data.length;
    const near = measure === 'population' ? cityBlocks.qualifying_population[index] : data.filter(row => row.nearest_km <= threshold).length;
    const unit = measure === 'population' ? '2020 block population' : 'tract reference points';
    const group = measure === 'population' ? 'blocks' : 'tracts';
    d3.select('.stats').html(`<div><strong>${num(total)}</strong><span>${unit}</span></div><div><strong>${fmt(near/total)}</strong><span>in qualifying ${group}</span></div><div><strong>${num(total-near)}</strong><span>in farther ${group}</span></div>`);
    d3.select('.measure-note').text(measure === 'population' ? `Each block’s population is assigned to its reference point. Qualifying means that point is within ${threshold.toFixed(1)} km; this is not walking access.` : `Each tract counts once, regardless of its population. Cutoff: ${threshold.toFixed(1)} km.`);
    d3.select('#hist-note').text(measure === 'population' ? '2020 population grouped by block-point distance.' : 'Number of tract reference points by distance.');

    const [width,height] = compactMap.matches ? [420,520] : [720,500];
    const map = d3.select<SVGSVGElement,unknown>('#map').attr('viewBox',`0 0 ${width} ${height}`);
    map.selectAll('*').remove();
    const projection = d3.geoMercator().fitExtent([[20,20],[width-20,height-20]], boundaries);
    const {marks:mapLayer, restore:restoreMap} = navigation(map,boundaries,projection,selectedCity,hideTooltip);
    const bands = ['#0072b2','#56b4e9','#e69f00','#d55e00'];
    const color = (distance:number) => bands[distance <= 0.6 ? 0 : distance <= 1.2 ? 1 : distance <= 2 ? 2 : 3];
    const tracts = mapLayer.selectAll<SVGCircleElement,Row>('circle.tract').data(data).join('circle').attr('class','tract').attr('cx',row=>projection(row.point)?.[0]??0).attr('cy',row=>projection(row.point)?.[1]??0).attr('r',3.8).attr('fill',row=>color(row.nearest_km)).attr('stroke','#fff').attr('stroke-width',.4).attr('opacity',.92);
    withTooltip(tracts, row=>row.name, row=>[['Nearest library',row.nearest_library],['Straight-line distance',`${row.nearest_km.toFixed(2)} km`],['2020 tract population',num(row.population)]]);
    const branches = mapLayer.selectAll<SVGRectElement,Library>('rect.library').data(libraries).join('rect').attr('class','library').attr('x',library=>(projection(library.point)?.[0]??0)-4).attr('y',library=>(projection(library.point)?.[1]??0)-4).attr('width',8).attr('height',8).attr('fill','#fff').attr('stroke','#20313d').attr('stroke-width',1.4);
    withTooltip(branches, library=>library.name, library=>[['Type','Listed public library'],['City',library.city]]);
    d3.select('#gap-note').text(`People in blocks farther than ${threshold.toFixed(1)} km, summed in 0.01° grid cells. Circle area represents population; cell centers do not locate residents. Tap or hover for details.`);
    const gap = d3.select<SVGSVGElement,unknown>('#gap-map').attr('viewBox',`0 0 ${width} ${height}`);
    gap.selectAll('*').remove();
    const {marks:gapLayer, restore:restoreGap} = navigation(gap,boundaries,projection,selectedCity,hideTooltip);
    const radius = d3.scaleSqrt().domain([0,10000]).range([0,16]);
    const cells = layers.blocks.grid.filter(cell=>cell.city === selectedCity && cell.farther_population[index]>0);
    cells.sort((a,b)=>b.farther_population[index]-a.farther_population[index]);
    const gapMarks = gapLayer.selectAll<SVGCircleElement,GridCell>('circle.cell').data(cells).join('circle').attr('class','cell')
      .attr('cx',cell=>projection(cell.point)?.[0]??0).attr('cy',cell=>projection(cell.point)?.[1]??0)
      .attr('r',cell=>radius(cell.farther_population[index])).attr('fill','#d55e00').attr('fill-opacity',.72)
      .attr('stroke','#fff').attr('stroke-width',.7);
    withTooltip(gapMarks, ()=>'Population gap cell', cell=>[
      ['Beyond cutoff',num(cell.farther_population[index])],
      ['Total population',num(cell.population)],
      ['Share beyond cutoff',fmt(cell.farther_population[index]/cell.population)],
      ['Area','0.01° grid cell; center is not a home location'],
    ]);
    restoreMap();
    restoreGap();
    const hist = d3.select<SVGSVGElement,unknown>('#hist').attr('viewBox','0 0 720 540');
    hist.selectAll('*').remove();
    const cap = Math.max(4, Math.ceil(d3.max(data,row=>row.nearest_km)??4), Math.ceil(cityBlocks.histogram_0_5km.length*.5));
    const bins = measure === 'population'
      ? cityBlocks.histogram_0_5km.map((value,i)=>({x0:i*.5,x1:(i+1)*.5,value}))
      : d3.bin<Row,number>().value(row=>row.nearest_km).domain([0,cap]).thresholds(d3.range(0,cap+.5,.5))(data).map(bin=>({x0:bin.x0??0,x1:bin.x1??0,value:bin.length}));
    const x = d3.scaleLinear().domain([0,cap]).range([58,692]);
    const y = d3.scaleLinear().domain([0,d3.max(bins,bin=>bin.value)??1]).nice().range([476,30]);
    hist.selectAll('rect').data(bins).join('rect').attr('x',bin=>x(bin.x0)+1).attr('y',bin=>y(bin.value)).attr('width',bin=>Math.max(0,x(bin.x1)-x(bin.x0)-2)).attr('height',bin=>476-y(bin.value)).attr('fill','#0072b2').attr('opacity',.82);
    hist.append('g').attr('transform','translate(0,476)').call(d3.axisBottom(x).ticks(6).tickFormat(value=>`${value} km`));
    hist.append('g').attr('transform','translate(58,0)').call(d3.axisLeft(y).ticks(5).tickFormat(value=>measure === 'population' ? d3.format('~s')(Number(value)) : d3.format(',')(Number(value))));
    hist.append('line').attr('x1',x(threshold)).attr('x2',x(threshold)).attr('y1',30).attr('y2',476).attr('stroke','#d55e00').attr('stroke-width',2).attr('stroke-dasharray','5 4');
    hist.append('text').attr('x',x(threshold)+8).attr('y',42).text(`${threshold.toFixed(1)} km`);

    if (measure === 'population') {
      const ranked = Object.entries(layers.blocks.tracts).filter(([id,tract])=>id.startsWith(selectedCity === 'Chicago' ? '17' : '36') && tract.farther_population[index]>0).sort((a,b)=>b[1].farther_population[index]-a[1].farther_population[index]).slice(0,10);
      d3.select('.details h2').text('Population in farther blocks by tract');
      d3.select('#table').html(`<table><thead><tr><th>Tract</th><th>Population in farther blocks</th><th>Total tract population</th><th>Share farther</th></tr></thead><tbody>${ranked.map(([id,tract])=>`<tr><td data-label="Tract">${id}</td><td data-label="Farther blocks">${num(tract.farther_population[index])}</td><td data-label="Tract population">${num(tract.population)}</td><td data-label="Share farther">${fmt(tract.farther_population[index]/tract.population)}</td></tr>`).join('')}</tbody></table>`);
    } else {
      const ranked = data.slice().sort((a,b)=>b.nearest_km-a.nearest_km).slice(0,10);
      d3.select('.details h2').text('Farthest tract reference points');
      d3.select('#table').html(`<table><thead><tr><th>Tract</th><th>Nearest library</th><th>2020 population</th><th>Distance</th></tr></thead><tbody>${ranked.map(row=>`<tr><td data-label="Tract">${row.id}</td><td data-label="Nearest library">${escapeHtml(row.nearest_library)}</td><td data-label="Population">${num(row.population)}</td><td data-label="Distance">${row.nearest_km.toFixed(2)} km</td></tr>`).join('')}</tbody></table>`);
    }
  }
  render();
  compactMap.addEventListener('change', render);
  new ResizeObserver(([entry])=>{
    const svg = entry.target as SVGSVGElement;
    const scale = entry.contentRect.width/svg.viewBox.baseVal.width;
    document.querySelectorAll<HTMLElement>('.gap-key i').forEach((dot,i)=>{
      dot.style.width = dot.style.height = 32*Math.sqrt([.1,.5,1][i])*scale+'px';
    });
  }).observe(document.querySelector('#gap-map')!);
}).catch(error => {app.textContent = `Dashboard data could not be loaded: ${error.message}`;});
