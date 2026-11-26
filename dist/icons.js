(() => {
  const shapes = {
    map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
    book: '<path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3zM12 6v15"/>',
    branch: '<circle cx="12" cy="4" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M12 6v5M5 17v-4l7-2 7 2v4"/>',
    medal: '<circle cx="12" cy="9" r="6"/><path d="m7.5 13-2 8 4-2 2.5 2 1-6m3.5-2 2 8-4-2"/>',
    guide: '<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5a2.5 2.5 0 1 0 0 3H20M5 4.5v16M9 6h7m-7 4h5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 7-2.5 6.5L7 17l3.5-7Z"/>',
    flame: '<path d="M12 2c1 4 5 5 4 9l3-3c4 7-1 14-7 14C3 22 2 13 6 8c0 3 1.5 4 2 4-1-4 3-7 4-10Z"/>',
    gem: '<path d="m3 8 4-5h10l4 5-9 13Z M3 8h18M8 8l4 13 4-13-4-5Z"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    down: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>',
    play: '<path d="m7 4 13 8-13 8Z" fill="currentColor" stroke="none"/>',
    flag: '<path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
    expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14M12 5v14"/>',
    leaf: '<path d="M4 19c8 3 17-4 16-15C9 3 3 8 4 16m0 4 10-10"/>',
    mountain: '<path d="m2 20 8-15 5 9 3-6 5 12ZM7 11l3 2 2-3"/>',
    wave: '<path d="M2 9q3 4 6 0t6 0 7 0M2 14q3 4 6 0t6 0 7 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    tower: '<path d="M5 21h14l-2-12 2-2V3h-3v3h-3V3h-3v3H8V3H5v4l2 2Zm4 0v-4a3 3 0 0 1 6 0v4"/>',
    stars: '<path d="m10 3 1.6 5.4L17 10l-5.4 1.6L10 17l-1.6-5.4L3 10l5.4-1.6zM19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z"/>',
    settings: '<path d="m10 3 4 0 .6 2.4 2.1 1.2 2.5-.6 2 3.5-1.8 1.8v2.4l1.8 1.8-2 3.5-2.5-.6-2.1 1.2L14 22h-4l-.6-2.4-2.1-1.2-2.5.6-2-3.5 1.8-1.8v-2.4L2.8 9.5l2-3.5 2.5.6 2.1-1.2z"/><circle cx="12" cy="12.5" r="3"/>',
    trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v3c0 3 2 4 5 4m9-7h4v3c0 3-2 4-5 4m-4 2v5m-5 2h10"/>',
    search: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
    check: '<path d="m4 12 5 5L20 6"/>', cross: '<path d="m5 5 14 14M5 19 19 5"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', bulb: '<path d="M9 18c0-3-4-4-4-9a7 7 0 1 1 14 0c0 5-4 6-4 9zm.5 3h5"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>', list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
    volume: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    ribbon: '<path d="M6 3h12v19l-6-4-6 4z"/>', rotate: '<path d="M4 9a8 8 0 1 1 0 7m0-13v6h6"/>'
  };
  window.icon = (name, size = 20) => '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + (shapes[name] || '') + '</svg>';
  window.rose = (cls = '') => '<svg class="' + cls + '" aria-hidden="true" viewBox="0 0 80 80" fill="none"><g stroke="currentColor"><circle cx="40" cy="40" r="27" stroke-width="1.7"/><circle cx="40" cy="40" r="23.4" stroke-width=".7"/><path d="m18 18 22 12 22-12-12 22 12 22-22-12-22 12 12-22Z" stroke-width="1.3"/><path d="m40 2 7 30 31 8-31 7-7 31-7-31L2 40l31-8Z" fill="currentColor"/><path d="M40 2v38l-7-8ZM78 40H40l7-8ZM40 78V40l7 7ZM2 40h38l-7 7Z" fill="#655331" stroke-width=".8"/><circle cx="40" cy="40" r="4.2" fill="#e5c78f"/></g></svg>';
})();
