import {setLabel,translate} from './i18n.js';
import {ui,formatMinutes} from './ui.js';

export function renderLineChart({document,series,metric='tasks',onSelectDay}){
  const {el,button}=ui(document);
  const wrap=el('section','line-chart');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 900 240');
  svg.setAttribute('role','img');
  setLabel(svg,metric==='tasks'?'Daily task count':'Daily estimated hours');
  const seriesName=s=>s.localizeName?translate(document,s.name):s.name;
  const seriesColor=s=>s.colorRole?`var(--cp-chart-${s.colorRole}, ${s.color||'#2b588e'})`:s.color||'var(--cp-chart-1, #2b588e)';
  const ns=(tag,attributes,text,parent=svg)=>{
    const n=document.createElementNS(svg.namespaceURI,tag);
    for(const [key,value]of Object.entries(attributes))n.setAttribute(key,value);
    if(text!=null)n.textContent=text;
    parent.append(n);
    return n;
  };
  const days=[...new Set(series.flatMap(s=>s.points.map(p=>p.day)))].sort();
  const value=p=>metric==='tasks'?p.tasks:p.minutes==null?null:p.minutes/60;
  const maximum=Math.max(1,...series.flatMap(s=>s.points.map(value).filter(n=>n!=null)));
  const top=metric==='tasks'?Math.ceil(maximum):Math.ceil(maximum*2)/2;
  const x=day=>55+days.indexOf(day)*820/Math.max(1,days.length-1);
  const y=n=>195-n/top*165;
  const baseline=y(0);

  const ticks=metric==='tasks'?Array.from({length:Math.min(4,top)+1},(_,i)=>Math.min(top,i*Math.ceil(top/4))):Array.from({length:5},(_,i)=>top*i/4);
  if(ticks.at(-1)!==top)ticks.push(top);
  for(const v of [...new Set(ticks)]){
    const yy=y(v);
    ns('line',{x1:55,x2:875,y1:yy,y2:yy,stroke:'var(--cp-border, #e5eaf2)','stroke-dasharray':v===0?'none':'3 3'});
    ns('text',{x:44,y:yy+4,'text-anchor':'end',fill:'var(--cp-muted, #6c7890)','font-size':11},metric==='tasks'?String(Math.ceil(v)):v.toFixed(1));
  }
  const tickEvery=Math.max(1,Math.ceil(days.length/10));
  days.forEach((day,index)=>{
    if(index%tickEvery===0||index===days.length-1)ns('text',{x:x(day),y:217,'text-anchor':'middle',fill:'var(--cp-muted, #6c7890)','font-size':11},day.slice(5));
  });

  for(const s of series){
    const color=seriesColor(s);
    let path='',areaPath='';
    let drawing=false,segStart=null,lastX=null;
    const closeArea=()=>{if(drawing&&segStart!==null&&lastX!==null){areaPath+=`L${lastX} ${baseline} L${segStart} ${baseline} Z `;}};
    for(const p of s.points){
      const v=value(p);
      if(v==null){closeArea();drawing=false;segStart=null;lastX=null;continue;}
      const px=x(p.day),py=y(v);
      path+=`${drawing?'L':'M'}${px} ${py} `;
      areaPath+=`${drawing?'L':'M'}${px} ${py} `;
      if(!drawing)segStart=px;
      lastX=px;drawing=true;
    }
    closeArea();
    if(areaPath&&series.length===1){
      ns('path',{d:areaPath.trim(),fill:color,'fill-opacity':'0.09',stroke:'none'});
    }
    if(path){
      ns('path',{d:path.trim(),stroke:color,'stroke-width':2.4,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
    }
    for(const p of s.points){
      const v=value(p);
      if(v==null)continue;
      const dot=ns('circle',{
        cx:x(p.day),cy:y(v),r:4,fill:color,stroke:'var(--cp-surface, #ffffff)','stroke-width':1.75,
        tabindex:0,role:'button',
        'aria-label':`${seriesName(s)}, ${p.day}: ${translate(document,metric==='tasks'?`${p.tasks} tasks`:formatMinutes(p.minutes))}`,
        'data-chart-day':p.day
      });
      dot.addEventListener('click',()=>onSelectDay?.(p.day));
      dot.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelectDay?.(p.day);}});
    }
  }

  wrap.append(svg);
  const legend=el('div','chart-legend');
  for(const s of series){
    const label=el('span','',s.name,!s.localizeName);
    label.style.borderLeft=`3px solid ${seriesColor(s)}`;
    legend.append(label);
  }
  wrap.append(legend);

  const details=el('details','chart-data');
  details.append(el('summary','','View daily data'));
  const table=el('table');
  const heading=el('tr');
  heading.append(el('th','','Date'));
  for(const s of series)heading.append(el('th','',s.name,!s.localizeName));
  table.append(heading);
  for(const day of days){
    const row=el('tr');
    const cell=el('td');
    cell.append(button(`View ${day}`,()=>onSelectDay?.(day),'text-button',day));
    row.append(cell);
    for(const s of series){
      const p=s.points.find(p=>p.day===day);
      row.append(el('td','',p==null||value(p)==null?'No data':metric==='tasks'?`${p.tasks} tasks`:formatMinutes(p.minutes)));
    }
    table.append(row);
  }
  details.append(table);
  wrap.append(details);
  return wrap;
}
