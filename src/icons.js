// Line icons drawn in the interface's gold tone (stroke uses currentColor).
const iconPaths={
 builds:'<path d="M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M7 14l3 3-4 4-3-3zM17 14l-3 3 4 4 3-3z"/>',
 planner:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
 items:'<path d="M8 3h8l3 3-2 4v10H7V10L5 6zM9 3c0 2 1.3 3 3 3s3-1 3-3M7 13h10"/>',
 aspects:'<path d="M12 3l8 9-8 9-8-9z"/><path d="M12 7l4 5-4 5-4-5z"/>',
 runes:'<path d="M12 2l8 5v10l-8 5-8-5V7z"/><path d="M9 8l3 4 3-4M12 12v5"/>',
 skills:'<path d="M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z"/>',
 paragon:'<path d="M12 2l10 10-10 10L2 12z"/><path d="M12 7l5 5-5 5-5-5z"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
 warplans:'<path d="M5 22V2"/><path d="M5 3h13l-3 4.5 3 4.5H5"/><path d="M9 6l2 1.5L9 9"/>',
 mercenary:'<path d="M5 11a7 7 0 0 1 14 0v4l-2 2v3H7v-3l-2-2z"/><path d="M9 13h2M13 13h2M12 4v5"/>',
 map:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/>',
 home:'<path d="M3 11l9-7 9 7M6 9v11h12V9M10 20v-6h4v6"/>',
 checkcircle:'<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>',
 target:'<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="M11 13l9-9M16 4h4v4"/>',
 flame:'<path d="M12 22c-4.4 0-7-2.8-7-6.5 0-4 3-6 4-10 2 2 2.5 4 2 6 1.5-1 2.5-3 2.5-5 3 2.5 5.5 6 5.5 9.5 0 3.7-2.6 6-7 6z"/><path d="M12 22c-2 0-3-1.3-3-3 0-2 2-3 2.5-5 1.5 1.3 3.5 3 3.5 5 0 1.7-1 3-3 3z"/>',
 pin:'<path d="M12 22s7-7.2 7-12.5A7 7 0 0 0 5 9.5C5 14.8 12 22 12 22z"/><circle cx="12" cy="9.5" r="2.5"/>',
 question:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7v.5M12 17h.01"/>',
 layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5M3 16l9 5 9-5"/>',
 chevron:'<path d="M9 5l7 7-7 7"/>',
 down:'<path d="M6 9l6 6 6-6"/>',
 bag:'<path d="M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2"/><path d="M5 12h14"/>',
 check:'<path d="M4 12.5l5 5L20 6.5"/>',
 dash:'<path d="M6 12h12"/>',
 qmark:'<path d="M8.5 8.5a3.5 3.5 0 1 1 4.9 3.2c-.9.4-1.4 1.2-1.4 2.1v.7M12 19h.01"/>',
 dungeon:'<path d="M4 21V9l8-6 8 6v12M9 21v-6a3 3 0 0 1 6 0v6M4 21h16"/>',
 tree:'<path d="M12 21v-8M12 13c-4 0-7-2-7-5 2 0 4 1 5 3-1-3 0-6 2-8 2 2 3 5 2 8 1-2 3-3 5-3 0 3-3 5-7 5z"/>',
 link:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
 overlay:'<rect x="3" y="4" width="18" height="14" rx="1"/><rect x="12" y="7" width="7" height="5"/>',
 book:'<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-7 8-7s7 2.5 8 7"/>'
};
function ico(name,cls=''){return '<svg class="ico '+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+(iconPaths[name]||'')+'</svg>';}
// Class emblem: horned helm used next to the build title.
const classEmblem='<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8c-11 0-18 9-18 20v12l6 10h7l-2-14h14l-2 14h7l6-10V28C50 17 43 8 32 8z"/><path d="M15 24C7 20 4 12 6 4c4 6 9 9 14 10M49 24c8-4 11-12 9-20-4 6-9 9-14 10"/><path d="M24 32h16M32 10v18"/></svg>';
