import * as d3 from 'd3';
import './style.css';

type Row = {id:string; name:string; city:string; point:[number,number]; nearest_km:number; nearest_library:string; within_1_2km:boolean};
const app = document.querySelector<HTMLDivElement>('#app')!;
const fmt = d3.format('.1%');
const num = d3.format(',');

fetch('/data/results.json').then(response => response.json() as Promise<Row[]>).then(rows => {
  const cities = ['New York City', 'Chicago'];
  app.innerHTML = `<header><div class="eyebrow">CIAO / OPEN DATA ATLAS</div><h1>How close is the nearest public library?</h1><p>A tract-level look at library proximity in two US cities. Distances are straight-line estimates from Census tract reference points.</p></header><main><nav aria-label="City selection"></nav><section class="stats" aria-label="Summary"></section><section class="panels"><div class="panel"><h2>Tract reference points</h2><p>Each dot is one tract. Warm colors mean farther from a library.</p><svg id="map" role="img" aria-label="Map of tract reference points colored by distance"></svg></div><div class="panel"><h2>Distance distribution</h2><p>Number of tracts by distance to the nearest library.</p><svg id="hist" role="img" aria-label="Histogram of library distance"></svg></div></section><section class="panel details"><h2>Farthest tract reference points</h2><div id="table"></div></section><footer>Sources: NYC Facilities Database, Chicago Public Library locations, US Census 2023 Gazetteer. Analysis: great-circle distance. <a href="/report.md">Methods and limitations</a></footer></main>`;
  const nav = d3.select('nav');
  cities.forEach(city => nav.append('button').text(city).attr('type','button').on('click', () => render(city)));

  function render(city:string) {
    const data = rows.filter(d => d.city === city);
    nav.selectAll('button').classed('active', function() {return d3.select(this).text() === city;});
    const near = data.filter(d => d.within_1_2km).length;
    d3.select('.stats').html(`<div><strong>${num(data.length)}</strong><span>tract reference points</span></div><div><strong>${fmt(near/data.length)}</strong><span>within 1.2 km</span></div><div><strong>${num(data.length-near)}</strong><span>farther than 1.2 km</span></div>`);

    const map = d3.select<SVGSVGElement,unknown>('#map').attr('viewBox','0 0 720 540');
    map.selectAll('*').remove();
    const projection = d3.geoMercator().fitExtent([[24,24],[696,516]], {type:'MultiPoint',coordinates:data.map(d=>d.point)});
    const color = d3.scaleThreshold<number,string>().domain([0.6,1.2,2,3]).range(['#0f766e','#57a796','#e3ae63','#c86c4c','#9b3d42']);
    map.selectAll('circle').data(data).join('circle').attr('cx',d=>projection(d.point)?.[0]??0).attr('cy',d=>projection(d.point)?.[1]??0).attr('r',3.1).attr('fill',d=>color(d.nearest_km)).attr('opacity',.78).append('title').text(d=>`${d.name}: ${d.nearest_km.toFixed(2)} km to ${d.nearest_library}`);
    const legend = map.append('g').attr('transform','translate(28,506)');
    ['≤0.6','≤1.2','≤2','≤3','>3 km'].forEach((label,i)=>{legend.append('circle').attr('cx',i*95).attr('r',5).attr('fill',color.range()[i]);legend.append('text').attr('x',i*95+11).attr('y',4).text(label);});

    const hist = d3.select<SVGSVGElement,unknown>('#hist').attr('viewBox','0 0 720 540');
    hist.selectAll('*').remove();
    const cap = Math.max(4, Math.ceil(d3.max(data,d=>d.nearest_km)??4));
    const bins = d3.bin<Row,number>().value(d=>d.nearest_km).domain([0,cap]).thresholds(d3.range(0,cap+.5,.5))(data);
    const x = d3.scaleLinear().domain([0,cap]).range([58,692]);
    const y = d3.scaleLinear().domain([0,d3.max(bins,d=>d.length)??1]).nice().range([476,30]);
    hist.selectAll('rect').data(bins).join('rect').attr('x',d=>x(d.x0??0)+1).attr('y',d=>y(d.length)).attr('width',d=>Math.max(0,x(d.x1??0)-x(d.x0??0)-2)).attr('height',d=>476-y(d.length)).attr('fill','#6e9b91');
    hist.append('g').attr('transform','translate(0,476)').call(d3.axisBottom(x).ticks(6).tickFormat(d=>`${d} km`));
    hist.append('g').attr('transform','translate(58,0)').call(d3.axisLeft(y).ticks(5));
    hist.append('line').attr('x1',x(1.2)).attr('x2',x(1.2)).attr('y1',30).attr('y2',476).attr('stroke','#263442').attr('stroke-dasharray','5 4');
    hist.append('text').attr('x',x(1.2)+8).attr('y',42).text('1.2 km');

    d3.select('#table').html(`<table><thead><tr><th>Tract</th><th>Nearest library</th><th>Distance</th></tr></thead><tbody>${data.slice().sort((a,b)=>b.nearest_km-a.nearest_km).slice(0,10).map(d=>`<tr><td>${d.id}</td><td>${d.nearest_library.replaceAll('&','&amp;').replaceAll('<','&lt;')}</td><td>${d.nearest_km.toFixed(2)} km</td></tr>`).join('')}</tbody></table>`);
  }
  render(cities[0]);
});
