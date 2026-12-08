
/* Multiples page. The stage is one set of copies of the motif that rearranges itself for each chapter.
   Needs motifs.js. */
 
const M = MOTIFS.multiples;
const $ = (s, r = document) => [...r.querySelectorAll(s)];
 
document.getElementById('defs').innerHTML =
    `<defs><symbol id="sym" viewBox="${M.viewBox}">${M.body}</symbol>` +
    `<radialGradient id="grad"><stop offset="0" stop-color="#F4BA79"/><stop offset="1" stop-color="#C24E65"/></radialGradient></defs>`;
 
/* Cover: four copies in the gradient, budding from the first --------------------------------- */
const cover = document.getElementById('cover');
const P = [[250, 250], [750, 250], [250, 750], [750, 750]];
cover.innerHTML = `<svg viewBox="0 0 1000 1000" aria-hidden="true">` + P.map(([x, y], i) =>
    `<g transform="translate(${x} ${y})"><use class="ctile" href="#sym" fill="url(#grad)" x="-250" y="-250" width="500" height="500" ` +
    `style="--i:${i};--sx:${250 - x}px;--sy:${250 - y}px"/></g>`).join('') + `</svg>`;
requestAnimationFrame(() => setTimeout(() => cover.classList.add('on'), 250));
 
/* The stage ---------------------------------------------------------------------------------- */
const W = 1600, H = 1000, N = 64;
const stage = document.getElementById('stage');
stage.setAttribute('viewBox', `0 0 ${W} ${H}`);
stage.setAttribute('preserveAspectRatio', 'xMidYMid slice');
stage.innerHTML = Array.from({ length: N }, (_, k) =>
    `<use class="tile rose" href="#sym" x="-50" y="-50" width="100" height="100" style="--k:${k};--x:${W / 2};--y:${H / 2};--s:10;--o:0"/>`).join('');
const tiles = $('.tile', stage);
 
/* Each layout lists [x, y, size, colour] for the copies it uses; the rest stay hidden. */
const LAYOUTS = {
    petals: () => [[150, 560, 1150, 'rose'], [650, 230, 190, 'rose'], [700, 590, 250, 'apricot'], [610, 870, 300, 'rose']],
    row: () => Array.from({ length: 6 }, (_, i) => [160 + i * 256, 150, 236, i % 2 ? 'apricot' : 'rose']),
    frame: () => {                         // a black tiled border, with room inside for the quote
        const C = 11, R = 7, S = 110, x0 = (W - C * S) / 2, y0 = (H - R * S) / 2, out = [];
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++)
            if (Math.min(c, r, C - 1 - c, R - 1 - r) < 2) out.push([x0 + c * S + S / 2, y0 + r * S + S / 2, S, 'ink']);
        return out;
    },
    field: () => {                         // a dense field, alternating rose and apricot
        const S = 200, out = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) out.push([c * S + S / 2, r * S + S / 2 - 300, S * 0.96, (r + c) % 2 ? 'apricot' : 'rose']);
        return out;
    },
    cluster: () => [[330, 420, 560, 'ink'], [760, 210, 190, 'ink'], [690, 480, 240, 'ink'], [1230, 640, 420, 'ink'], [1400, 940, 170, 'ink']],
    one: () => [[W / 2, H / 2, 1500, 'rose']]
};
 
function arrange(name) {
    const items = LAYOUTS[name]();
    tiles.forEach((t, k) => {
        const it = items[k];
        t.style.setProperty('--x', it ? it[0] : W / 2);
        t.style.setProperty('--y', it ? it[1] : H / 2);
        t.style.setProperty('--s', it ? it[2] : 10);
        t.style.setProperty('--o', it ? 1 : 0);
        if (it) t.setAttribute('class', `tile ${it[3]}`);
    });
}
 
/* Whichever chapter is crossing the middle of the screen sets the arrangement. */
const chapters = $('.chapter');
const watch = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    chapters.forEach(c => c.classList.toggle('on', c === e.target));
    arrange(e.target.dataset.layout);
}), { rootMargin: '-45% 0px -45% 0px' });
chapters.forEach(c => watch.observe(c));
 
/* Images are seen through the motif's own shape. */
const shape = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${M.viewBox}">${M.body}</svg>`)}")`;
document.documentElement.style.setProperty('--shape', shape);
 
/* Placeholder essay text: replace the .lorem paragraphs in present.html with your own. */
const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';
$('.lorem').forEach(p => { p.textContent = Array(+p.dataset.n || 1).fill(LOREM).join(' '); });
 
/* The wordmark spans the full width, as on the print cover, whatever typeface is in use. */
const mark = document.querySelector('.wordmark');
const fitMark = () => {
    mark.style.fontSize = '100px';
    mark.style.fontSize = (100 * (mark.parentElement.clientWidth - parseFloat(getComputedStyle(mark.parentElement).paddingInline) * 2) / mark.scrollWidth) + 'px';
};
fitMark();
addEventListener('resize', fitMark);
if (document.fonts) document.fonts.ready.then(fitMark);
 