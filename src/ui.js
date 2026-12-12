import {setText,setLabel} from './i18n.js';

const ICON_PATHS = {
  brand: 'M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M7 3v5m10-5v5M7 17h10M9 16a3 3 0 0 1 6 0',
  today: 'M3 18h18M5 21h14M6 15a6 6 0 1 1 12 0M12 2v3M2 14h1M21 14h1M4 6l2 2M20 6l-2 2',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
  palette: 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3A2.2 2.2 0 0 1 16 14h2a3 3 0 0 0 3-3c0-4.4-4.5-8-9-8zM7 12h.2M9 8h.2m4-.5h.2M17 10h.2',
  history: 'M3 5v5h5M4 9a9 9 0 1 1 1 9M12 7v5l3 2',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  play: 'M7 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  arrowRight: 'M4 12h16m-6-6 6 6-6 6',
  calendar: 'M5 4h14v16H5z M8 2v4 M16 2v4 M5 9h14 M8 13h2 M14 13h2 M8 17h2',
  tasks: 'M9 6h11 M9 12h11 M9 18h11 M3 6l1 1 2-2 M3 12l1 1 2-2 M3 18l1 1 2-2',
  planner: 'M4 5h16v15H4z M4 10h16 M10 10v10 M8 3v4 M16 3v4',
  workload: 'M4 4v16h17 M7 15l4-5 4 3 5-7',
  settings: 'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',
  refresh: 'M20 8a8 8 0 0 0-14-3L3 8 M3 3v5h5 M4 16a8 8 0 0 0 14 3l3-3 M21 21v-5h-5',
  close: 'M6 6l12 12 M18 6l-12 12',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  check: 'M5 13l4 4L19 7',
  undo: 'M9 14l-4-4 4-4 M5 10h9a5 5 0 0 1 0 10h-2',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  sliders: 'M4 7h16 M4 17h16 M9 4v6 M15 14v6',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  warning: 'M10.3 4.7a2 2 0 0 1 3.4 0l8 13.5a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 10v4m0 3h.01',
  info: 'M12 16v-4 M12 8h.01 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  external: 'M14 5h5v5 M10 14L19 5 M19 13v6H5V5h6',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3 M5 11h14v9H5z',
  unlock: 'M7 11V8a5 5 0 0 1 9.5-2 M5 11h14v9H5z'
};

export function ui(document){
  const el=(tag,className,text,literal=false)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!=null)setText(node,text,literal);
    return node;
  };
  const contentButton=(label,handler,className='control',text='')=>{
    const node=el('button',className,text,className==='task-title');
    node.type='button';
    node.dataset.controlId=label;
    node.addEventListener('click',handler);
    return node;
  };
  const button=(label,handler,className='control',text=label)=>{
    const node=contentButton(label,handler,className,text);
    setLabel(node,className==='task-title'?{key:'Open {title}',values:{title:text}}:label);
    return node;
  };
  const input=(label,value,type='text',handler,{live=false}={})=>{
    const node=el('input');
    node.type=type;
    node.value=value??'';
    setLabel(node,label);
    node.dataset.controlId=label;
    if(handler){
      const update=()=>handler(type==='number'?Number(node.value):node.value);
      node.addEventListener('change',update);
      if(live)node.addEventListener('input',update);
    }
    return node;
  };
  const field=(label,node,literal=false)=>{
    const wrap=el('label','field',label,literal);
    wrap.append(node);
    return wrap;
  };
  const select=(label,options,value,handler)=>{
    const node=el('select');
    setLabel(node,label);
    node.dataset.controlId=label;
    for(const [key,text,literal]of options){
      const option=el('option','',text,literal);
      option.value=key;
      node.append(option);
    }
    node.value=value;
    if(handler)node.addEventListener('change',()=>handler(node.value));
    return node;
  };
  const disclosure=(label,className='settings-section',description,iconName)=>{
    const node=el('details',className),summary=el('summary');
    node.dataset.disclosure=label;
    summary.dataset.controlId=`Expand ${label}`;
    if(iconName)summary.append(icon(iconName,'ui-icon setting-icon'));
    summary.append(el('span','disclosure-title',label));
    if(description!=null)summary.append(el('span','disclosure-value',description));
    node.append(summary);
    return node;
  };
  const help=(...messages)=>{
    const node=disclosure('How it works','help-disclosure');
    node.dataset.disclosure=`Help ${messages[0]}`;
    node.querySelector('summary').dataset.controlId=node.dataset.disclosure;
    for(const message of messages)node.append(el('p','hint',message));
    return node;
  };
  const icon=(name,className='ui-icon')=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    for(const [key,value] of Object.entries({
      viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.75',
      'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',
      focusable:'false',class:className
    }))svg.setAttribute(key,value);
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',ICON_PATHS[name]||ICON_PATHS.calendar);
    svg.append(path);
    return svg;
  };
  return {el,button,contentButton,input,field,select,disclosure,help,icon};
}

export function newId(prefix='id'){
  return `${prefix}-${globalThis.crypto?.randomUUID?.()||`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`;
}
export const formatMinutes=n=>n>=60?`${Math.floor(n/60)}h${n%60?` ${Math.round(n%60)}m`:''}`:`${Math.round(n)} min`;

export function courseColor(code) {
  const value = String(code || '');
  let hash = 0;
  for (const character of value) hash = (31 * hash + character.codePointAt(0)) >>> 0;
  return `var(--cp-chart-${hash % 4 + 1})`;
}
