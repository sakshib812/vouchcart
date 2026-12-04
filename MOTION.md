# Homepage motion

The design tokens in `src/styles/arrival-tokens.css` define the forest, ivory and gold palette, local Instrument Serif and DM Sans faces, fluid display scale, body and label sizes, and timing curves. Arrival styles live in `src/styles/arrival.css`; the following chapters use `src/styles/chapters.css`.

| Component | Behaviour |
| --- | --- |
| Arrival | Responsive local WebP landscape with a 14-second light drift, sparse dust and static grain. A bottom scrim separates the controls from the landscape. |
| SplitHeading | Words rise through masks for 900 ms with a 40 ms stagger and expo-out easing. |
| BracketButton | Four corner markers move 4 px, a gold sweep confirms hover, and fine pointers displace the button slightly. |
| Hero3DStage / ArrivalScene | Local vector posters render in the initial HTML. Idle hydration and intersection start the separate WebGL chunk. The visible stage cycles through the phone, deck and extruded bolt every 4.5 seconds. Each transition takes 1.2 seconds with quartic easing and a camera dolly. Horizontal drag turns the objects. A local studio reflection map supplies metal highlights. |
| FullscreenMenu | A native modal dialog traps focus, handles Escape and restores the trigger. Links rise at 40 ms intervals. The open-status calculation uses Asia/Kolkata. |
| SideDots | Eight homepage anchors track the active chapter. Department pages supply their own destinations. |

Reduced motion, Save-Data and reported device memory of 2 GB or less select the poster renderer. These modes keep the poster static. WebGL errors also leave the poster visible. The renderer stops drawing outside the viewport or in a hidden tab. DPR is capped at 1.6. Touch scrolling stays native.

## After Arrival

ScrollTrigger progressively reveals the manifesto and opens the gift-card fan. The proof figures count once over 1.15 seconds. Desktop scrolling pins the handset scene and selects catalogue photography for three brands. Each brand can also be selected directly. The handset rail supports dragging, arrow buttons, keyboard scrolling and native touch scrolling.

Gift cards turn over in 750 ms and expose the selected brand’s denominations and enquiry actions. The brand bands run in opposite directions, pause on hover and have a pause control. The estimator formats face values in Indian rupees and includes the brand, card value, quantity and total in the WhatsApp handoff.

Lenis runs only on wide fine-pointer devices reporting zero touch points. Reduced motion restores final counts, native scrolling and stationary artwork. Astro navigation tears down observers, scroll triggers and the smooth-scroll instance.
