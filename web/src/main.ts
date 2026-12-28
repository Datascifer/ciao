import * as d3 from 'd3';
import type { FeatureCollection } from 'geojson';
import './style.css';

type Point = [number, number];
type Row = {id:string; name:string; city:string; point:Point; nearest_km:number; nearest_library:string};
type Library = {id:string; name:string; city:string; point:Point};
type Layers = {rows:Row[]; libraries:Library[]; nyc:FeatureCollection; chicago:FeatureCollection};
const app = document.querySelector<HTMLDivElement>('#app')!;
const cities = ['New York City', 'Chicago'];
const thresholds = [0.6, 1.2, 2];
const fmt = d3.format('.1%');
const num = d3.format(',');

async function load(): Promise<Layers> {
  const files = ['results.json', 'libraries.json', 'nyc_boundaries.geojson', 'chicago_boundaries.geojson'];
  const values = await Promise.all(files.map(async file => {
    const response = await fetch(`/data/${file}`);
    if (!response.ok) throw new Error(`Could not load ${file}`);
    return response.json();
  }));
  return {rows:values[0], libraries:values[1], nyc:values[2], chicago:values[3]};
}

function escapeHtml(value:string):string {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

load().then(layers => {
  app.innerHTML = `<header><div class="eyebrow">CIAO / OPEN DATA ATLAS</div><h1>How close is the nearest public library?</h1><p>A tract-level look at library proximity in two US cities. Distances are straight-line estimates from Census tract reference points.</p></header><main><div class="controls"><nav aria-label="City selection"></nav><div class="threshold"><span>Distance cutoff</span><div role="group" aria-label="Distance cutoff"></div></div></div><section class="stats" aria-label="Summary"></section><section class="panels"><div class="panel"><h2>Library proximity map</h2><p>Tract reference points are colored by distance. Outlined squares mark libraries.</p><svg id="map" role="img" aria-label="Map of tract reference points and public libraries"></svg></div><div class="panel"><h2>Distance distribution</h2><p>Number of tracts by distance to the nearest library.</p><svg id="hist" role="img" aria-label="Histogram of library distance"></svg></div></section><section class="panel details"><h2>Farthest tract reference points</h2><div id="table"></div></section><footer>Sources: NYC Facilities Database, Chicago Public Library locations, US Census 2023 Gazetteer, city boundaries. Analysis: great-circle distance. <a href="/report.md">Methods and limitations</a></footer></main>`;
  let selectedCity = cities[0];
  let threshold = 1.2;
  const nav = d3.select('nav');
  cities.forEach(city => nav.append('button').attr('type','button').text(city).on('click', () => {selectedCity=city; render();}));
  const cutoff = d3.select('.threshold div');
  thresholds.forEach(value => cutoff.append('button').attr('type','button').text(`${value.toFixed(1)} km`).on('click', () => {threshold=value; render();}));

  function render() {
    const data = layers.rows.filter(row => row.city === selectedCity);
    const libraries = layers.libraries.filter(library => library.city === selectedCity);
    const boundaries = selectedCity === 'Chicago' ? layers.chicago : layers.nyc;
    nav.selectAll('button').classed('active', function() {return d3.select(this).text() === selectedCity;}).attr('aria-pressed',function() {return d3.select(this).text() === selectedCity;});
    cutoff.selectAll('button').classed('active', function() {return d3.select(this).text() === `${threshold.toFixed(1)} km`;}).attr('aria-pressed',function() {return d3.select(this).text() === `${threshold.toFixed(1)} km`;});
    const near = data.filter(row => row.nearest_km <= threshold).length;
    d3.select('.stats').html(`<div><strong>${num(data.length)}</strong><span>tract reference points</span></div><div><strong>${fmt(near/data.length)}</strong><span>within ${threshold.toFixed(1)} km</span></div><div><strong>${num(data.length-near)}</strong><span>farther than ${threshold.toFixed(1)} km</span></div>`);

    const map = d3.select<SVGSVGElement,unknown>('#map').attr('viewBox','0 0 720 540');
    map.selectAll('*').remove();
    const projection = d3.geoMercator().fitExtent([[24,24],[696,470]], boundaries);
    const path = d3.geoPath(projection);
    map.selectAll('path').data(boundaries.features).join('path').attr('d',feature=>path(feature)??'').attr('fill','#e5eee9').attr('stroke','#aec8c2').attr('stroke-width',.8);
    const color = d3.scaleThreshold<number,string>().domain([0.6,1.2,2,3]).range(['#0f766e','#57a796','#e3ae63','#c86c4c','#9b3d42']);
    map.selectAll('circle.tract').data(data).join('circle').attr('class','tract').attr('cx',row=>projection(row.point)?.[0]??0).attr('cy',row=>projection(row.point)?.[1]??0).attr('r',3.1).attr('fill',row=>color(row.nearest_km)).attr('opacity',.85).append('title').text(row=>`${row.name}: ${row.nearest_km.toFixed(2)} km to ${row.nearest_library}`);
    map.selectAll('rect.library').data(libraries).join('rect').attr('class','library').attr('x',library=>(projection(library.point)?.[0]??0)-3.5).attr('y',library=>(projection(library.point)?.[1]??0)-3.5).attr('width',7).attr('height',7).attr('fill','#fff').attr('stroke','#20313d').attr('stroke-width',1.4).append('title').text(library=>library.name);
    const legend = map.append('g').attr('transform','translate(28,507)');
    ['≤0.6','≤1.2','≤2','≤3','>3 km'].forEach((label,i)=>{legend.append('circle').attr('cx',i*90).attr('r',5).attr('fill',color.range()[i]);legend.append('text').attr('x',i*90+10).attr('y',4).text(label);});
    legend.append('rect').attr('x',480).attr('y',-5).attr('width',10).attr('height',10).attr('fill','#fff').attr('stroke','#20313d');
    legend.append('text').attr('x',496).attr('y',4).text('Library');

    const hist = d3.select<SVGSVGElement,unknown>('#hist').attr('viewBox','0 0 720 540');
    hist.selectAll('*').remove();
    const cap = Math.max(4, Math.ceil(d3.max(data,row=>row.nearest_km)??4));
    const bins = d3.bin<Row,number>().value(row=>row.nearest_km).domain([0,cap]).thresholds(d3.range(0,cap+.5,.5))(data);
    const x = d3.scaleLinear().domain([0,cap]).range([58,692]);
    const y = d3.scaleLinear().domain([0,d3.max(bins,bin=>bin.length)??1]).nice().range([476,30]);
    hist.selectAll('rect').data(bins).join('rect').attr('x',bin=>x(bin.x0??0)+1).attr('y',bin=>y(bin.length)).attr('width',bin=>Math.max(0,x(bin.x1??0)-x(bin.x0??0)-2)).attr('height',bin=>476-y(bin.length)).attr('fill','#6e9b91');
    hist.append('g').attr('transform','translate(0,476)').call(d3.axisBottom(x).ticks(6).tickFormat(value=>`${value} km`));
    hist.append('g').attr('transform','translate(58,0)').call(d3.axisLeft(y).ticks(5));
    hist.append('line').attr('x1',x(threshold)).attr('x2',x(threshold)).attr('y1',30).attr('y2',476).attr('stroke','#263442').attr('stroke-dasharray','5 4');
    hist.append('text').attr('x',x(threshold)+8).attr('y',42).text(`${threshold.toFixed(1)} km`);

    const farthest = data.slice().sort((a,b)=>b.nearest_km-a.nearest_km).slice(0,10);
    d3.select('#table').html(`<table><thead><tr><th>Tract</th><th>Nearest library</th><th>Distance</th></tr></thead><tbody>${farthest.map(row=>`<tr><td>${row.id}</td><td>${escapeHtml(row.nearest_library)}</td><td>${row.nearest_km.toFixed(2)} km</td></tr>`).join('')}</tbody></table>`);
  }
  render();
}).catch(error => {app.textContent = `Dashboard data could not be loaded: ${error.message}`;});
