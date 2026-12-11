# Phase 4 — Virtual Lab DKV Creative Studio

Phase 4 adds ten interactive, local-first creative-production simulators. The scenes are rendered procedurally with Canvas 2D primitives, gradients, paths, overlays, and meters; they do not rely on static photographs or external image assets.

## Access and operation

- Open **Virtual Labs** in the application sidebar. It is available in the signed-out product preview as well as a configured session.
- Choose a lab from the ten-card selector, or use **Prev / Next** inside the scene card.
- Change a slider or select. The canvas scene and relevant metrics update immediately.
- Read the model notes, then expand understanding by changing one variable at a time.
- Use **Reset** to restore that lab's starting controls and clear its practice checks.
- Practice checks remain in React state for the current page session. They are not saved, graded, or written to Supabase/LMS.

## Labs and model boundaries

| # | Simulator | Interactive model | Important boundary |
|---|---|---|---|
| 1 | Exposure Triangle | Aperture, shutter time, and ISO feed an EV100 calculation, relative brightness preview, and histogram-like indicator. | Brightness is display-scaled against an approximately EV 13 reference; not a calibrated meter, RAW histogram, sensor profile, or camera noise simulation. |
| 2 | Depth of Field | Aperture, focal length, and focus distance change a procedural background blur proxy while the drawn subject remains crisp. | Canvas blur is not optical ray tracing, a depth-of-field calculator, or aperture-shaped bokeh. Sensor, circle-of-confusion, output-size, and background-distance details are simplified. |
| 3 | Shutter Speed & Motion Blur | Shutter time, subject speed, and panning determine a motion-trail proxy on a drawn runner and scene. | A 2D horizontal translation only; no 3D motion, rolling shutter, real stabilization, or lens blur. |
| 4 | White Balance | Synthetic light sources, camera Kelvin, and green–magenta tint alter a procedural portrait and color chart. | RGB overlays illustrate color cast; they do not model spectral power distributions, camera matrices, RAW/log profiles, or visual adaptation. |
| 5 | Camera Lens | Focal length, crop factor, camera distance, and locked/matched framing change FOV and the drawn scene. | Horizontal FOV uses a 36 mm reference width and crop factor. Scene depth is 2D and lens distortion is omitted. Perspective changes only when the camera position is changed to match framing. |
| 6 | Lighting Setup | Key angle, relative source size, fill, and rim alter a vector portrait, shadow gradients, and lighting indicators. | Not radiosity, inverse-square falloff, real room reflections, or a calibrated fixture-output model. |
| 7 | Product Photography Virtual Studio | Choose a product silhouette and adjust key angle, softbox size, fill, gloss, and rotation to alter drawn highlights and shadows. | Shapes and materials are 2D gradients/paths, not BRDF/path tracing. No liquid transmission, caustics, label texture, or product-color calibration. |
| 8 | Camera Shot & Angle | Shot size, camera elevation, focal length, and distance reframe a simplified scene and subject. | Silhouettes and 2D perspective are illustrative. Shot meanings depend on context, blocking, culture, and audience rather than having a universal interpretation. |
| 9 | Virtual Video Production Studio | Frame rate and shutter angle derive shutter time; camera-move intensity and aperture affect the production monitor scene. | Synthetic frame and motion proxy only; no sensor readout, codec/encoder, color pipeline, focus breathing, rolling shutter, or audio recording. |
| 10 | Live Streaming Studio | Layout, resolution, bitrate, audio level, and latency update a program preview and readiness indicators. | Bitrate thresholds are teaching references only. Actual needs depend on platform, codec, frame rate, motion, network headroom, audio, and encoder settings. No live capture/stream is sent. |

## Code map

- `src/lib/virtualLabs.ts` — typed simulator contracts, defaults, input schemas, metric calculators, technical notes, limitations, and practice prompts.
- `src/components/virtual-lab/SimulationCanvas.tsx` — responsive Canvas 2D renderers and scene primitives.
- `src/components/virtual-lab/VirtualLabControls.tsx` — typed range/select controls and formatted live values.
- `src/pages/VirtualLabPage.tsx` — selector, metrics, controls, explanations, limitations, reset, exercises, and navigation between labs.
- `src/App.tsx` and `src/components/AppShell.tsx` — application route/view and always-visible sidebar entry, including no-account preview access.

## Quality / accessibility notes

- Controls use native range inputs and selects, with explicit labels and current-value outputs.
- Lab selection buttons expose `aria-pressed`; practice steps expose check state, and reset has a descriptive accessible name.
- Canvas scene labels identify the selected simulation and state that its output is a teaching model, not device calibration.
- Layout adapts from a compact mobile column to a wide scene-plus-control layout.
- No camera, microphone, network, LMS, or database permissions are requested by the labs.

Run project checks from the repository root:

```sh
npm run typecheck
npm run build
```
