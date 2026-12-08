
/* Origins: landing page. Builds the tiled ornaments and handles hover / tap / focus.
   Requires motifs.js (the three ornament SVGs) to be loaded first. */
 
const svg = (vb, body, fit = 'slice') =>
    `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true" focusable="false">${body}</svg>`;
 
/* Ornaments. The 1600 x 1600 field is cropped to the panel.
   single: one motif, very large.  centered: grid grown outward from the middle tile.
   Otherwise: a plain grid (size = tile size, px / py = spacing). */
const TILING = {
    origins:   { single: true, size: 1400 },
    multiples: { centered: true, size: 170, px: 170, py: 170 },
    traces:    { size: 150, px: 150, py: 150 }
};
 
const tile = (name, x, y, size, style = '') =>
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><use class="tile" href="#sym-${name}" ` +
    `x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" style="${style}"/></g>`;
 
function ornament(name) {
    const m = MOTIFS[name], t = TILING[name], N = 1600, C = N / 2;
    let tiles = '';
    if (t.single) {
        tiles = tile(name, C, C, t.size);
    } else if (t.centered) {
        const R = Math.ceil(C / t.px);
        for (let r = -R; r <= R; r++) for (let c = -R; c <= R; c++) {
            // g = generation (ring) the copy belongs to; sx / sy = offset back to its parent
            tiles += tile(name, C + c * t.px, C + r * t.py, t.size,
                `--g:${Math.max(Math.abs(c), Math.abs(r))};--sx:${-Math.sign(c) * t.px}px;--sy:${-Math.sign(r) * t.py}px`);
        }
    } else {
        const cols = Math.ceil(N / t.px) + 2, rows = Math.ceil(N / t.py) + 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const x = C + (c - cols / 2) * t.px, y = C + (r - rows / 2) * t.py;
            const d = Math.hypot(x - C, y - C) / t.px; // distance from centre, in tiles
            tiles += tile(name, x, y, t.size, `--d:${d.toFixed(2)};--o:${Math.max(0.15, 1 - d * 0.1).toFixed(2)}`);
        }
    }
    return svg(`0 0 ${N} ${N}`, `<defs><symbol id="sym-${name}" viewBox="${m.viewBox}">${m.body}</symbol></defs>${tiles}`);
}
 
/* The motif as a CSS mask: this is the shape a panel takes when it docks. */
const shape = name => {
    const m = MOTIFS[name];
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m.viewBox}">${m.body}</svg>`)}")`;
};
 
/* Build the layers ----------------------------------------------------------- */
const fold = document.querySelector('.centerfold');
const panels = [...fold.querySelectorAll('.panel')];
 
panels.forEach(p => {
    const name = p.dataset.section;
    p.querySelector('.ornament').innerHTML = ornament(name);
    p.style.setProperty('--shape', shape(name));
});
 
/* Size the fade behind each title to the title itself, so it still fits after a typeface change. */
function fitFade(panel) {
    const h2 = panel.querySelector('.plate h2'), meta = panel.querySelector('.plate .meta');
    const o = panel.querySelector('.ornament');
    o.style.setProperty('--fade-w', h2.offsetWidth + 'px');
    o.style.setProperty('--fade-h', (meta.offsetTop + meta.offsetHeight - h2.offsetTop) + 'px');
}
const watcher = new ResizeObserver(entries => entries.forEach(e => fitFade(e.target.closest('.panel'))));
panels.forEach(p => {
    fitFade(p);
    watcher.observe(p.querySelector('.plate h2'));
    watcher.observe(p.querySelector('.plate .meta'));
});
if (document.fonts) document.fonts.ready.then(() => panels.forEach(fitFade));
 
/* Interaction ---------------------------------------------------------------- */
// Invisible, fixed hit targets over the docks (see .slot in style.css).
const slots = panels.map(p => {
    const a = document.createElement('a');
    a.className = 'slot';
    a.dataset.section = p.dataset.section;
    a.href = p.getAttribute('href');
    a.tabIndex = -1;
    a.setAttribute('aria-hidden', 'true');
    fold.appendChild(a);
    return a;
});
 
function activate(name) {
    fold.removeAttribute('data-back');
    fold.toggleAttribute('data-active', !!name);
    if (name) fold.dataset.active = name;
    [...panels, ...slots].forEach(el => el.classList.toggle('is-active', el.dataset.section === name));
}
 
/* Hover intent: a change only happens once the pointer has settled on its target, so sweeping
   across the page doesn't set things off. Milliseconds: open from the overview, swap between
   sections, and return to the overview. */
const WAIT = { open: 140, swap: 90, back: 260 };
let pending, timer;
 
function intend(next) {                       // next: a section name, or null for the overview
    const now = fold.dataset.active || null;
    fold.toggleAttribute('data-back', next === null && now !== null); // margin lights up while waiting to return
    if (next === now) { clearTimeout(timer); pending = undefined; return; }
    if (next === pending) return;             // already waiting on this one
    clearTimeout(timer);
    pending = next;
    timer = setTimeout(() => { pending = undefined; activate(next); },
                       next === null ? WAIT.back : now === null ? WAIT.open : WAIT.swap);
}
 
fold.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const hit = e.target.closest('.slot, .panel');
    intend(hit ? hit.dataset.section : null);  // the black frame means "back to the overview"
});
 
fold.addEventListener('pointerleave', e => {
    if (e.pointerType === 'touch') return;
    clearTimeout(timer); pending = undefined;
    activate(null);
});
 
fold.addEventListener('focusin', e => {
    const panel = e.target.closest('.panel');
    if (panel && panel.dataset.section !== fold.dataset.active) { clearTimeout(timer); pending = undefined; activate(panel.dataset.section); }
});
 
// Touch: first tap opens a section, a second tap follows the link; tapping the frame resets.
fold.addEventListener('click', e => {
    if (e.target === fold) return activate(null);
    const el = e.target.closest('.slot, .panel');
    if (el && el.dataset.section !== fold.dataset.active) {
        e.preventDefault();
        clearTimeout(timer); pending = undefined;
        activate(el.dataset.section);
    }
});