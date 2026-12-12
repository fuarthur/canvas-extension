const campus = `<svg xmlns="http://www.w3.org/2000/svg" class="campus" viewBox="0 0 740 270" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<defs>
 <linearGradient id="campus-sky" x2="0" y2="1"><stop stop-color="var(--sky-top, #1d416d)"/><stop offset=".45" stop-color="var(--sky-mid, #5f94c5)"/><stop offset=".78" stop-color="var(--sky-edge, #fdb188)"/><stop offset="1" stop-color="var(--sky-base, #ffda99)"/></linearGradient>
 <linearGradient id="campus-sun" x2="0" y2="1"><stop stop-color="#fff4c7"/><stop offset=".9" stop-color="#ffb168"/></linearGradient>
 <pattern id="campus-windows" width="16" height="21" patternUnits="userSpaceOnUse"><path d="M3 1h6v11H3z" fill="#ffd397" opacity=".88"/></pattern>
 <g id="campus-tree"><path fill="currentColor" d="M-2 0v-28c-20 1-22-17-12-26-5-17 5-21 7-28 7-21 24 5 21 18 10 4 11 26 1 31q-4 5-12 5V0z"/></g>
 <g id="campus-tower"><path d="M0 0h60v-102l-30-10-30 10zM-4-108h68v7H-4zM2-114h56v6H2zM6-115q0-36 24-37 24 1 24 37H6zM25-152v-12l5-8 5 8v12zM29-180h2v17h-2z" fill="#183960"/><circle cx="30" cy="-85" r="12" fill="#ffd494"/><path class="minute-hand" d="M30-85v-8" fill="none" stroke="#183960" stroke-width="2.1" stroke-linecap="round"/><path class="hour-hand" d="M30-85v-6" stroke="#183960" stroke-width="2.5" stroke-linecap="round"/><path fill="#47749f" d="M4-61h6v53H4zM16-61h6v53h-6zM28-61h6v53h-6zM40-61h6v53h-6zM52-61h4v53h-4z"/></g>
</defs>
<path fill="url(#campus-sky)" d="M0 0h740v270H0z"/>
<g class="campus-stars" fill="#fff4cf">
 <circle cx="311" cy="78" r="2"/><circle cx="364" cy="31" r="1.8"/><circle cx="409" cy="84" r="1.5"/>
 <circle cx="372" cy="131" r="1.5"/><circle cx="513" cy="54" r="2"/><circle cx="622" cy="106" r="2"/>
 <circle cx="649" cy="41" r="1.5"/><circle cx="681" cy="78" r="2"/>
 <path d="M440 23l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM674 77l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
 <circle cx="467" cy="91" r="37" fill="#fff5d1"/><circle cx="467" cy="91" r="48" fill="#fff5d1" opacity=".1"/>
</g>
<g class="campus-day"><circle cx="464" cy="170" r="138" fill="#ffd88a" opacity=".08"/><circle cx="464" cy="170" r="112" fill="#ffcf95" opacity=".2"/><circle cx="464" cy="170" r="85" fill="url(#campus-sun)"/>
<g fill="none" stroke-linecap="round"><path d="M253 99h143m-37 8h64m86-45h81m-42-8h57m35 74h70m-420 32h118" stroke="#ffdfbd" stroke-width="3" opacity=".52" class="clouds"/><path d="M379 66q7-1 12 6 3-8 12-9m-55 15q5 0 9 5 2-6 8-7m48-34q5 0 8 5 3-7 9-7" stroke="#193b68" class="birds" stroke-width="2.2"/></g></g>
<path fill="var(--skyline, #627c9d)" d="M170 232v-70h84v-25h12v-18h6v18h16v43h49v-17h25v43h58v-18h32v24h46v-54h25v-21h15v21h29v64h60v-73h39v-39h17v38h63v140z"/>
<path fill="#365883" d="M190 260v-54h109l50-24 46 24h83v-10h164v-28h98v102H190z"/>
<use href="#campus-tower" x="541" y="237"/><path d="M450 237v-46h96v46h54v-46h83v48z" fill="#1d3c62"/><path d="M450 235v-36h88v36zm154 0v-36h77v36z" fill="url(#campus-windows)"/>
<g color="#20466e"><use href="#campus-tree" x="342" y="250"/><use href="#campus-tree" x="384" y="258"/><use href="#campus-tree" x="424" y="245"/><use href="#campus-tree" x="676" y="246"/></g>
<g color="#0d2646"><use href="#campus-tree" transform="translate(312 268) scale(1.52)"/><use href="#campus-tree" transform="translate(715 258) scale(1.7)"/><use href="#campus-tree" x="650" y="266"/><path d="M0 218Q288 203 438 243T740 230V270H0z" fill="currentColor"/></g>
</svg>`;

export function campusClock(document, localTime) {
  const [hours, minutes] = localTime.split(':').map(Number);
  const template = document.createElement('template');
  template.innerHTML = campus;
  const scene = template.content.firstElementChild;
  scene.querySelector('.hour-hand').setAttribute('transform', `rotate(${hours * 30 + minutes / 2} 30 -85)`);
  scene.querySelector('.minute-hand').setAttribute('transform', `rotate(${minutes * 6} 30 -85)`);
  scene.dataset.light = hours < 6 || hours >= 20 ? 'night' : hours < 10 ? 'dawn' : hours < 17 ? 'day' : 'dusk';
  return scene;
}
