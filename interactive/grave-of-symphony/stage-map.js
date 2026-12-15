function stagePoint(radius, degrees) {
  const radians = degrees * Math.PI / 180;
  return [300 + radius * Math.cos(radians), 276 - radius * Math.sin(radians)]
    .map(value => Number(value.toFixed(2)));
}
function band(inner, outer, start, end) {
  return `M ${stagePoint(outer,start)} A ${outer} ${outer} 0 0 0 ${stagePoint(outer,end)}
    L ${stagePoint(inner,end)} A ${inner} ${inner} 0 0 1 ${stagePoint(inner,start)} Z`;
}
// Each instrument has a fixed seat. A saved ensemble uses the same geometry as the live stage.
const seatingRows = [
  [[114,150],[114,115],[114,64],[114,28]],
  [[178,134],[178,112],[178,90],[178,68],[178,46]],
  [[237,82],[237,68],[237,54],[237,40]],
  [[237,131],[237,106]]
];
function orchestraMap(ids = []) {
  const wings = `M ${stagePoint(260,0)} A 260 260 0 0 0 ${stagePoint(260,32)}
    L ${stagePoint(142,32)} A 142 142 0 0 0 ${stagePoint(142,148)}
    L ${stagePoint(260,148)} A 260 260 0 0 0 ${stagePoint(260,180)}
    L ${stagePoint(86,180)} A 86 86 0 0 1 ${stagePoint(86,0)} Z`;
  const outlines = [wings,band(153,203,35,145),band(214,260,35,88.5),band(214,260,91.5,145)];
  let seat = 0;
  const zones = outlines.map((d,i) => {
    const seats = seatingRows[i].map(([radius,angle]) => {
      const [x,y] = stagePoint(radius,angle);
      const id = ++seat;
      return `<circle data-seat="${id}" class="seat ${ids.includes(id)?'occupied':''}" cx="${x}" cy="${y}" r="6"/>`;
    }).join('');
    return `<g class="zone"><path d="${d}"/>${seats}</g>`;
  }).join('');
  const names = ids.map(i=>tracks[i-1].instrument).join(', ');
  return `<svg class="orchestra" viewBox="26 4 548 286" role="img" aria-label="${names || 'Empty orchestra'}">${zones}<path class="podium" d="M280 269 Q300 262 320 269 L320 276 Q300 270 280 276 Z"/></svg>`;
}
