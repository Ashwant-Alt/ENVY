const paths = {
  volume:'M3 9h4l5-4v14l-5-4H3z M16 8a5.5 5.5 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  collapse:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  arrows:'M5 9l7-6 7 6M5 15l7 6 7-6',
  return:'M21 5v10H4m6-6-6 6 6 6',
  close:'M5 5l14 14M5 19 19 5',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  pin:'M19 10c0 4.6-7 11-7 11S5 14.6 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  menu:'M3 7h18M3 12h18M3 17h18',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15',
  camera:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11H2V8a1 1 0 0 1 1-1z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sun:'M16.6 12a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 1 1 9.2 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  cloud:'M7 18a5 5 0 1 1 0-10 6.5 6.5 0 0 1 12.5 2A4 4 0 0 1 19 18Z',
  mist:'M3 10h13M8 14h13M2 18h14M5 6h16',
  rain:'M6 14A4 4 0 0 1 6 6a6 6 0 0 1 11.5 1A3.6 3.6 0 1 1 19 14M10 12l-2 4m8-4-2 4m-3 2-1 2m-4-2-1 2m11-2-1 2',
  moon:'M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z',
  eye:'M1.5 12s4-7 10.5-7 10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Zm14 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  horse:'M6 21c.6-4 5.4-6.4 6-11-2.2 1-3 3-7 3L3 11l4-6 1-3 3 2c6.5-.3 8.8 5.2 10 11l-3-1 2 7ZM8.5 7.5h.1M13 6c2.5 1.5 3.7 4 4 6',
  wing:'M12 15C10 6 6 6 1 4c2 5 1 10 7 12-3 0-3 2-4 4 4-1 6-1 8-5 2 4 4 4 8 5-1-2-1-4-4-4 6-2 5-7 7-12-5 2-9 2-11 11z',
  gallop:'M4 12l5-7 5 7M9 14l5-7 6 7M5 20h14',
  brake:'M8 6v12M16 6v12',
  ridge:'M2 19 10 5l5 8 3-4 5 10z M7 11l3 2 3-2',
  town:'M2 11 12 3l10 8M5 9v12h14V9m-9 12v-7h4v7',
  bridge:'M2 8h20M2 5v14m20-14v14M2 14c3-5 6-5 10 0 4-5 7-5 10 0M2 18q2-2 5 0t5 0 5 0 5 0',
  boat:'M3 15h18l-4 5H7ZM12 2v13M12 3l7 9h-7M9 6l-5 6h5Z',
  mill:'M8 21l2-8m4 0 2 8M6 21h12M12 10 5 4 3 7l9 3-6 7-3-2 9-5 7 6 2-3-9-3 6-8 3 3Z',
  shroom:'M3 13C1 8 8 3 12 3s11 5 9 10c-4 1-14 1-18 0Zm7 .6L8 20q4 2 8 0l-2-6.4M8 9h.1m4-2h.1m4 4h.1',
  falls:'M2 4h6q2 0 2 4v9m-5-9h1v8m8 0V8q0-4 3-4h5m-4 12V9h2M2 20q2-2 5 0t5 0 5 0 5 0'
};
export function icon(key){
  return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
}
export function setIcon(el,key){el.dataset.icon=key;el.innerHTML=icon(key)}
export function drawIcons(){document.querySelectorAll('[data-icon]').forEach(el=>setIcon(el,el.dataset.icon))}
