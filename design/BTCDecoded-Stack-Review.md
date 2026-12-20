# BTCDecoded: the immersive stack
**For Grokbot and maintainers. Review before merge.**

The desktop and mobile homepage opens with “Meet the stack” and a cinematic still. The WebGL sculpture enters as the visitor scrolls. The chapters are
in one natural scroll: **01 BLVM** (“Bitcoin. Verified by you.”), **02 Intelligence**
(“Search. Read. Verify.”), and **03 Plebly** (“Fund open Bitcoin work.”).

## Design to preserve
- BTCDecoded owns the stacked parent mark. Keep the square bracket glyph on BLVM.
- Intelligence uses the orange curly-brace mark against a separate full-bleed
  smoked-glass archive image. Its name and heading remain live text.
- Plebly uses only its existing wordmark in brand purple, with no badge or second label, and a violet glass sculpture against the same
  low-key black backdrop. The section labels Plebly an independent funding platform;
  it is not another BTCDecoded software product.
- The chapter boundaries, art movement and layer lighting track native scrolling or
  chapter links. The mesh shifts and separates. Desktop pointer movement is a small
  tilt, not a continuous carousel. Do not intercept wheel/touch or add scroll snapping.

## Implementation and accessibility
- `pages/index.js` + `components/FlagshipStack.module.css` are the homepage.
  Existing navigation/footer, login, docs, installation, and trial flows are unchanged.
- `lib/flagshipStack.js` is a dependency-free WebGL 1 renderer. It lazy-loads and
  only renders on input/layout updates. Screen-space travel is restrained. The cinematic WebP opener is the default and remains visible if WebGL is unavailable. Reduced-motion mode
  retains all content with a cinematic still and no art movement. A touch layout puts art
  below CTAs, not behind the mobile copy.
- The three chapters are real links/HTML, not canvas hit targets. The canvas and
  decorative art are hidden from assistive tech. Focus, URL anchors and standard
  browser history should work without JavaScript.
- Home-only changes. No dependencies, workflow changes, generated `docs/` edits,
  or version claims. GitHub Pages builds from Next.js only after merge to main.
- The Plebly wordmark is extracted from its official https://plebly.fund/logo.jpeg; #7C2CBF was sampled from the source background and applied only to the wordmark. New Intelligence and
  Plebly glass artwork are original concept treatments (not product UI screenshots).
  See the corresponding filenames in `public/assets/stack/`.

## Review this in a browser
1. Open the homepage and scroll from the assembled stack through all three chapters.
   Try chapter links with keyboard, change directions mid-transition, and reload a
   deep link such as `/#index`. No dead zones or content shifts.
2. Test current Safari on an iPhone and Chrome at 320, 390, 768, and 1440px.
   Verify the Intelligence chapter has the same visual scale as BLVM, and the mark
   and both links read clearly at every breakpoint.
3. Turn on Reduce Motion, and separately disable WebGL. Confirm the hero's still
   fallback, chapter navigation and all CTAs still work. Keep CTA contrast at least
   AA and pointer/focus targets at least 44px.
4. Keep the focused desktop scene and type, but prefer static art if GPU capability
   or device limits make the 3D renderer unavailable.
