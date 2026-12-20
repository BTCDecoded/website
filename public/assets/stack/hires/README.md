# Stack chapter textures

These WebPs are **restored 4K-width derivatives**, not native 4K masters. The
approved source framing, shadows, glow color and normalized perspective anchors
are retained. A subpixel super-resolution pass (ESPCN ×3) restores luminance detail;
the original color and original static images are preserved. Only the
transition texture and wide desktop source select these files.

| Texture | Approved source | Output |
| --- | --- | --- |
| Meet the stack | 1500 × 1000 | 3840 × 2560 |
| Meet the stack, portrait | 900 × 857 | 3840 × 3657; 2560 × 2438 responsive variant |
| BLVM glass wave | 1536 × 1024 | 3840 × 2560 |
| Intelligence archive | 1440 × 960 | 3840 × 2560 |
| Plebly funding | 1440 × 960 | 3840 × 2560 |

The 4K desktop canvas budget is 3840 × 2160. Smaller displays render at their
physical pixel density up to the device and canvas limits, rather than forcing
every phone to draw a full 4K frame.

Production uses WebP and lazy per-shot texture loads instead of making every
phone fetch every 4K source on the first view. The 2560px portrait variant
avoids uploading an oversized portrait texture to mobile GPUs. Accessibility
fallbacks render the chapter images in the normal reading order.
