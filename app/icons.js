const paths={
  Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'All tools':'M3 6l9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 4 9-4',
  Favorites:'M12 2l3 6.5 7 .9-5.2 5 1.3 7-6.1-3.5-6.1 3.5 1.3-7-5.2-5 7-.9z',
  Recent:'M3 5v5h5M3 10a9 9 0 119 11 9 9 0 01-8-5M12 7v6l3 2',
  Settings:'M9 4l1-2h4l1 2 2 1 2-.3 2 3.5-1.5 2V14l1.5 2-2 3.5-2-.5-2 1-1 2h-4l-1-2-2-1-2 .5L3 16l1.5-2v-4L3 8l2-3.5L7 5zM15.5 12a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0',
  Gaming:'M8 6h8q4-1 5 5l1 6q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-6q1-6 5-5zM6 11h4M8 9v4M15 12h.2M18 10h.2',
  Discover:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M16 8l-2 6-6 2 2-6z',
  Productivity:'M20 11v8q0 2-2 2H5q-2 0-2-2V6q0-2 2-2h10M8 11l4 4L22 4',
  'Text & Writing':'M4 8V4h16v4M12 4v16M8 20h8',
  Developer:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18',
  Calculators:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M8 7h8M8 12h.3m3.7 0h.3m3.7 0h.3M8 16h.3m3.7 0h.3m3.7 0v2',
  'Files & Media':'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
  Everyday:'M10 3l2.5 7L19 12l-6.5 2L10 21l-2-7-6-2 6-2zM19 2v6m-3-3h6',
  search:'M18 10.5a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0M16 16l5 5',
  sun:'M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  moon:'M20 15A9 9 0 019 4a9 9 0 1011 11z',
  list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  next:'M5 12h14m-6-6 6 6-6 6',out:'M5 19L19 5M6 5h13v13',close:'M5 5l14 14M19 5L5 19',
  video:'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M16 10l6-4v12l-6-4z',
  zip:'M5 2h10l5 5v15H5zM10 2v2h2v2h-2v2h2v2h-2v2M9 14h4v4H9z',
  bolt:'M14 2L4 14h7l-1 8 10-13h-7z',
  target:'M20 12a8 8 0 11-16 0 8 8 0 0116 0M12 1v6m0 10v6M1 12h6m10 0h6m-11 0h.1',
  mouse:'M5 9a7 7 0 0114 0v6a7 7 0 01-14 0zM12 3v6M5 10h14',
  pulse:'M2 12h5l3-9 4 18 3-9h5',
  sliders:'M3 7h10m4 0h4M3 17h4m4 0h10M17 7a2 2 0 11-4 0 2 2 0 014 0M11 17a2 2 0 11-4 0 2 2 0 014 0',
  teams:'M12 8a4 4 0 11-8 0 4 4 0 018 0M2 20q0-5 6-5t6 5M16 5a3 3 0 010 6M17 15q5 0 5 5',
  notes:'M4 4h16v11l-6 6H4zM14 21v-6h6M8 9h8M8 13h3',
  pomodoro:'M20 14a8 8 0 11-16 0 8 8 0 0116 0M10 2h4m-2 4V2m6 6 2-2M12 14l3-4',
  percentage:'M4 20L20 4M10 7a3 3 0 11-6 0 3 3 0 016 0M20 17a3 3 0 11-6 0 3 3 0 016 0',
  'json-format':'M9 3q-4 0-3 5 0 4-4 4 4 0 4 4-1 5 3 5M15 3q4 0 3 5 0 4 4 4-4 0-4 4 1 5-3 5',
  'image-resizer':'M3 3h18v18H3zM3 18l6-6 4 4 3-3 5 5M16 8a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0',
  globe:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M2 12h20M12 2q-9 10 0 20 9-10 0-20'
};
export function icon(key,size=19){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key] || paths.globe}"/></svg>`;
}
export function tile(f){
  const key = paths[f.id]? f.id : f.kind==='game'? f.icon : ({timer:'pomodoro',stopwatch:'pomodoro',json:'json-format',imageBase64:'image-resizer',unit:'sliders',text:'Text & Writing',timezone:'globe'}[f.kind]|| f.category);
  const shade = ['zip','notes','Everyday','teams'].includes(key)?'amber':
    ['pomodoro','video','pulse'].includes(key)?'coral':
    ['target','percentage','Productivity','sliders'].includes(key)?'mint':
    ['mouse','Calculators','Files & Media','image-resizer','globe'].includes(key)?'blue':
    ['bolt','Developer','json-format','Text & Writing'].includes(key)?'purple':'sky';
  return `<span class="tile ${shade}">${icon(key,23)}</span>`;
}
