# Flodoro design system

## Direction

Flodoro is a pocket field journal with places to visit and keepsakes to collect. Warm paper, moss-green controls, brass details, and painted environments carry the identity. A lamp mark links the header, environment labels, and collection. The lobby pairs an illustrated mission with a single setup surface. The focus view uses the full scene as a quiet backdrop and the collection reads as one journal page.

UI/UX Pro Max informed touch targets, hierarchy, motion, and accessible control states. Baseline UI informed spacing, keyboard behavior, and short feedback transitions. The shadcn MCP registry and component audit were consulted. The local Base UI Maia components provide the runtime primitives.

## Tokens

| Role | Light | Dark | Use |
| --- | --- | --- | --- |
| Background | `#f7f6ef` | `#18211c` | Site canvas |
| Card | `#fffdf7` | `#232e26` | Paper panels and navigation |
| Foreground | `#202c24` | `#f2f0e4` | Main typography |
| Muted foreground | `#535e52` | `#bac6b8` | Help and secondary labels |
| Primary | `#28533d` | `#a3c6a8` | Start, Done, progress, selected controls |
| Secondary | `#e8ede0` | `#304435` | Quiet selections and badge surfaces |
| Input outline | `#778876` | `#778a76` | Text input and select boundaries |
| Focus ring | `#367a57` | `#add2ae` | Keyboard outline |
| Forest / brass | `#233c2f` / `#ecce89` | Shared | Art captions, mission reveal, keepsakes |

Semantic variables live in `src/flodoro.css` and feed the existing Tailwind/shadcn mapping in `src/index.css`. Keep decorative scene colors independent of the contrast-tested UI palette. On art, use solid labels or the forest scrim before placing text.

- **Type** uses Figtree Variable for controls, labels, and the timer, and a Georgia serif stack for editorial headings. Main headings scale from roughly 32 to 64 px. The countdown uses tabular numerals and scales to 132 px on a wide screen.
- **Spacing** uses a 4 px base with 8, 12, 16, 24, and 32 px steps. The content shell caps at 74 rem with 16–48 px gutters. Responsive board gaps run from 16–30 px. Art and setup stack below 54 rem.
- **Shape** uses 12 px controls, 24 px scene and paper corners, and circular keepsake seals. A fine border and soft shadow separate raised surfaces.
- **Access** uses 44 px minimum primary touch targets, labeled form fields, a visible focus ring, and a static path for every animation. Status announcements cover state changes and avoid repeating the timer digits. Dark, light, and system appearance options are available alongside reduced motion.

## Components and interactions

| Component | Use |
| --- | --- |
| `Screen` | Responsive shell, short entry, and heading focus on navigation |
| `Action` and `PrimaryAction` | Shared shadcn Button skin, primary hierarchy, and Motion press response |
| `SceneImage` | Crop-safe decorative artwork with solid text overlays |
| `LevelBadge`, `Meter`, and `KeepsakeSeal` | Compact progression, accessible bar semantics, and earned or locked cosmetics |
| `Lobby` | Task, default or custom randomized range presentation, mode choice, reveal, reroll, and direct mission/scene selection |
| `FocusSession` and `SessionResult` | Deadline-driven work and break clocks, neutral exit, and completion layout |
| `Collection` and preferences | Lifetime progress, persistent keepsake equipment, recent focus history, and local settings |

Motion loads its DOM animation features through one shared provider. The envelope unseals in 520 ms. Scene details fade in at 25%, 50%, and 75% elapsed and stay in place between milestones. Animate opacity or transforms. Reduced motion removes transitions, quiet mode keeps the active scene static, and the reveal switch controls the envelope independently.

## Phase boundaries

The timer drives work and breaks. The novelty engine supplies mission, environment, and completion copy. The [local persistence layer](PERSISTENCE.md) stores settings, recovery data, recent missions, completion receipts, and progression. The result uses a short Motion count-up, level accent, and a stamp for each new keepsake. Its actions and static XP value are available immediately.

## Artwork

The active catalog uses original vector illustrations for Enchanted Forest, Moonlit Observatory, Cloud Workshop, and Lakeside Retreat. Each scene provides a surface, foreground, muted text, accent, accent foreground, and timer scrim through the same CSS variables. These variables scope to the illustrated panels. Form controls and navigation use the common application tokens. Decorative Motion details appear at timer milestones and settle without a loop. Quiet mode hides them, and reduced motion applies the static milestone state.

Rest Progress uses the existing meter, paper surface, and confirmation dialog. Unlocks pair a ticket icon with readable status text. Completion's **Skip animation** also settles the Rest Progress animation. The retreat shares the focus countdown layout and offers a skip action during its entrance.

### Earlier artwork

The earlier three 1536 × 1024 scene illustrations were generated with ImageGen and are preserved as JPEGs and WebP variants under `public/flodoro/`. The greenhouse JPEG remains the social preview. The app mark is `public/flodoro/mark.svg`.

| Environment | File |
| --- | --- |
| Greenhouse | `public/flodoro/greenhouse.jpg` |
| Window Study | `public/flodoro/study.jpg` |
| Harbor at Dusk | `public/flodoro/harbor.jpg` |

### Generation prompts

- **Greenhouse.** Original premium indie game environment illustration for Flodoro, no text or UI. A cozy old botanical greenhouse at golden hour, viewed from inside down a stone path toward a tall arched glass doorway. Rounded iron frames, patina, terracotta pots, dense overgrown ferns and leaves, deep forest greens, a few small ochre and cream flowers, warm slanted light, softly textured painterly gouache style with sophisticated editorial color and cinematic depth. A small warm brass lantern hangs near the doorway, a subtle visual motif. Arrange visually rich details at sides and the focal doorway in the upper middle, lower foreground gently darker, crop-friendly centered composition. Horizontal landscape 3:2, full bleed, detailed, beautiful, artisan illustrated scene, no people, no typography, no logo, no frames.
- **Study.** Original premium indie game environment illustration for Flodoro, no text or UI. Cozy window study at sunset: interior of an old cottage, tall window centered onto rolling moss hills, low bookcase, wood writing table, terracotta cup, small amber brass lantern, amber papers, antique timber, soft peach evening light. Sophisticated painterly gouache with gently tactile texture, deep warm browns and sage, cinematic depth. Compose landscape 3:2, crop-friendly central focal window; lower foreground darker; no people or typography.
- **Harbor.** Original premium indie game environment illustration for Flodoro, no text or UI. A quiet old harbor at dusk, framed by a slightly weathered wood boathouse opening, a small boat tied to a stone landing, distant grass cliffs, indigo sea, warm brass lantern on a mooring post, peach afterglow against soft blue shadows. Sophisticated painterly gouache with gently tactile texture, cinematic depth, cozy serene atmosphere, landscape 3:2, crop-friendly central focal shelter and lantern, no people or typography.
