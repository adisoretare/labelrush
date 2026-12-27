// Small illustrated expedition patches. The planets, coasts and buildings
// are decorative. Progress and scores always come from the campaign save.
window.LRAtlas = (() => {
  const cream='#fff2cd', ink='#14392f'
  const landscapes={
    mars: `<path fill="#f3a45b" d="M0 0h100v100H0z"/>
      <circle cx="65" cy="33" r="13" fill="#ffefae"/>
      <path fill="#c4522f" d="m0 63 17-28 15 11 16-17 20 24 11-10 21 5v52H0z"/>
      <path fill="#813724" d="m9 72 26-18 9 2 4-27 21 24-19-7 11 13-38 15z"/>
      <path fill="#ffd491" d="m0 60 32-1 35 6 24-5 9 10v30H0z"/>
      <path fill="#ae432a" d="m0 70 50-7-32 10 54-7-42 11 33 8-11 13H0z"/>
      <path fill="${ink}" d="m100 52-20 1-13 8 11 2-17 8-13 1 32 19 20-8z"/>`,
    ocean: `<path fill="#7dcfbe" d="M0 0h100v100H0z"/>
      <circle fill="#ffda71" cx="62" cy="33" r="13"/>
      <path fill="#136268" d="m0 58 26-18 11-1 9-9 10 16 17 2 27-9v61H0z"/>
      <path fill="#e2f1ce" d="M0 54q19-7 51 1t49-4v49H0z"/>
      <path fill="#268f89" d="M0 56q16-6 47 3t53-4v45H0z"/>
      <path fill="#133f49" d="M100 58Q67 70 0 61v39h100z"/>
      <path fill="none" stroke="#fb996f" stroke-linecap="round" stroke-width="4" d="M40 88l-2-29m1 18L26 67v-9m13 13 10-7 1-6m-13 5-6-4m28 23 3-13 8-4 1-5"/>`,
    forest: `<path fill="#e6d895" d="M0 0h100v100H0z"/>
      <circle cx="61" cy="34" fill="#f9aa58" r="14"/>
      <path fill="#7eaa77" d="m0 35 27 3 19 15 24-11 30-4v62H0z"/>
      <path fill="#377557" d="M0 60Q64 50 100 73v27H0z"/>
      <path fill="#b9ddbd" d="M74 53Q22 65 54 68t-41 22l39 6q43-25 9-29t13-14"/>
      <path fill="${ink}" d="m11 73 12-17h-7l10-17h-5l11-19 10 19h-5l10 17h-6l8 13-14-1v16H0zm43 5 10-13h-5l8-12h-4l8-13 9 13h-4l9 12h-5l12 16z"/>`,
    factory: `<path fill="#f5ba66" d="M0 0h100v100H0z"/>
      <circle fill="#ffe4a5" cx="39" cy="35" r="15"/>
      <path fill="#8d422b" d="M0 59h54l2-30h8l1 28h5l2-37h9l2 35h17v45H0z"/>
      <path fill="#234941" d="M0 58 30 39v13l21-13v13l18-11v16h31v43H0z"/>
      <path fill="#ffdda0" d="M18 57h9v8h-9zm15 0h9v8h-9zm15 0h9v8h-9zm15 0h9v8h-9zM31 71h39v3H31z"/>
      <path stroke="#fff4dd" stroke-width="3" d="M56 34h8m8-3h10"/>`,
    lunar: `<path fill="#20354b" d="M0 0h100v100H0z"/>
      <circle fill="#9ad7d4" cx="64" cy="34" r="14"/>
      <path fill="#478791" d="M58 21q20 16 8 27c12-1 17-16 7-25z"/>
      <path d="M33 25v10m-5-5h10m37 18v6m-3-3h6m-58-9h7m-3-4v7" stroke="${cream}" stroke-width="2"/>
      <path fill="#acb3bc" d="m0 47 20 6 7-5 10 8 21-4 17 11 25-8v45H0z"/>
      <path fill="#596577" d="m0 48 31 16 16-3 15 9 38-15v45H0z"/>
      <path fill="#f8c263" d="M37 50q11 16 24-1L40 36q-6 6-3 14zm8 4h6v11h-6zm-5 10h16v3H40z"/>
      <path stroke="${cream}" stroke-width="2.4" d="M46 49l7-12"/><circle fill="${cream}" cx="53" cy="37" r="2"/>`
  }
  function seal(id,earned,scope='cover') {
    const ring=earned?'#ffcd56':cream
    return `<svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true">
      <defs><clipPath id="at-${scope}-${id}"><circle cx="50" cy="50" r="37"/></clipPath></defs>
      <circle cx="50" cy="50" r="48" fill="${ink}" stroke="${ring}" stroke-width="3"/>
      <circle cx="50" cy="50" r="43" fill="none" stroke="${ring}" stroke-width="2" stroke-dasharray="1.5 4.13"/>
      <g clip-path="url(#at-${scope}-${id})">${landscapes[id]}</g>
      <circle cx="50" cy="50" r="37" fill="none" stroke="${ring}" stroke-width="2"/>
      ${earned?`<circle cx="50" cy="83" r="14" fill="${ring}" stroke="${ink}" stroke-width="3"/><path d="m43 82 5 5 9-10" stroke="${ink}" fill="none" stroke-width="4"/>`:''}
    </svg>`
  }
  return Object.freeze({seal})
})()
