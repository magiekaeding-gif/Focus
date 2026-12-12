// icons.js: the dotted icon set. Every icon is drawn on a 28x28 grid; the dotted look comes from the CSS classes .i and .o.
export const IC={
  list:'<path d="M10 8h14M10 14h14M10 20h14"/><g fill="currentColor" stroke="none"><circle cx="4.5" cy="8" r="1.8"/><circle cx="4.5" cy="14" r="1.8"/><circle cx="4.5" cy="20" r="1.8"/></g>',
  cfg:'<path d="M3 8h22M3 14h22M3 20h22"/><g fill="currentColor" stroke="none"><circle cx="10" cy="8" r="3.5"/><circle cx="19" cy="14" r="3.5"/><circle cx="8" cy="20" r="3.5"/></g>',
  pause:'<path d="M10 6v16M18 6v16"/>',
  check:'<path d="M5 15l6 6 12-13"/>',
  back:'<path d="M17 4l-9 10 9 10"/>',
  x:'<path d="M6 6l16 16M22 6L6 22"/>',
  edit:'<path d="M5 23l1.5-6L19 4.5 23.5 9 11 21.5zM16 7.5l4.5 4.5"/>',
  plus:'<path d="M14 5v18M5 14h18"/>',
  chevron:'<path d="M6 10l8 8 8-8"/>'
};
export const ic=(n,c='i o',sz=28)=>`<svg width="${sz}" height="${sz}" viewBox="0 0 28 28" class="${c}" aria-hidden="true">${IC[n]}</svg>`;
