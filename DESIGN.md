# Setyar Design Direction

Reading this as: Persian (RTL) offline-first strength training planner and workout logger for everyday lifters, in a high-contrast utility-first dark and light language, dial ENERGY 2 / RHYTHM 2 / MOTION 1.

## Dials

- **ENERGY 2 (Balanced)**: Clear focal hierarchy on the active workout card and primary session actions without agency theatrics.
- **RHYTHM 2 (Consistent with deliberate breaks)**: Each screen opens with one hero/summary anchor followed by structured workout or log rows.
- **MOTION 1 (Calm)**: Feedback relies on subtle hover/focus transitions and one loading indicator that stops under `prefers-reduced-motion`.

## Decisions (R-31)

- **Color System (R-01, R-21, R-29)**: Neutral slate/light-slate base paired with one primary accent (`--mint`: `#43d9b2` dark / `#0d7c63` light) for active workout progress and primary CTAs, plus `--warn` and `--danger` reserved strictly for effort ceilings, conflicts, and destructive/error states. Both dark and light themes ship via `data-theme` so users can read comfortably in dim gyms or bright rooms. `#ff694f` appears solely on `.muscleKey:before` to match the target muscle highlight in the 3D anatomical diagrams (`exercises/*.webp`).
- **Gradients (R-01)**: One linear-gradient scrim exists on `.hero::after` solely to keep white/dark session typography legible over the background workout photo; all other cards and buttons stay solid.
- **Typography (R-06)**: `Dastkhat-Variable.woff2` provides clean Persian legibility and numeric clarity across sets, reps, and weights.
- **Icons (R-04)**: `lucide-react` 1.8px stroke icons match the weight of the Persian UI type and are mapped to concrete domain actions (`CalendarPlus` for planning, `Utensils` for meal guides, `CircleHelp` for exercise Q&A, `Dumbbell`/`Timer`/`BookOpen` for training controls).
- **Border Radius & Elevation (R-11, R-12)**: A constrained scale (`8px`, `12px`, `16px`, `9999px`) separates inputs/buttons from cards and full-pill chips; shadows are limited to floating modals, sticky save bars, active tab pills, and the mobile bottom navigation bar.
- **Glassmorphism (R-10)**: `backdrop-filter: blur` is capped at two overlay surfaces (`.shade` modal backdrop and the fixed mobile bottom navigation bar) so foreground controls remain distinct.
