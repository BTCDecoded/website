# Stack explorer: review notes

The homepage keeps the “Meet the stack” opener and the existing BLVM, Intelligence,
and Plebly chapters. **Enter the stack** now leads to a real interactive 3D model,
not a muted decorative overlay. On a sufficiently tall screen, native scroll
changes the selected slab while the model stays in view for a short distance.
Nothing intercepts wheel or vertical touch scrolling.

- Pick a layer or tap its geometry. Drag to orbit. Arrow keys also rotate.
  Zoom, Separate/Assemble, and Reset change the actual WebGL view.
- A loaded GPU model labels itself Interactive 3D, never before WebGL succeeds.
  If WebGL is unavailable, users can still inspect every layer and follow
  its chapter link. Reduced motion skips the scroll reveal and automatic 3D;
  explicitly choosing a layer works without tweening.
- A sticky, homepage-only menu keeps real chapter and product destinations.
  Footer quick links stay visible; Resources is a native disclosure for
  the long tail. Inner pages and account behavior are not replaced.
- Plebly remains an independent funding platform; the violet scene and official
  purple wordmark remain in its chapter.

## Browser QA
Verified in Chromium at 320, 390, 768, and 1440 CSS px. Verified scroll focus,
touch/desktop drag with before/after GPU renders, explicit layer selection,
layer separation/reset, menu dismissal, footer disclosure, reduced motion, and
the no-WebGL fallback. A real device Safari sweep is still recommended
before calling iPhone Safari verified. The Next.js static build and existing
test suite ran without changing deployment configuration.
