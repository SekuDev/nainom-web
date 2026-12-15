# DesignCore 1.0
Reusable visual and interaction standard, applied on top of MotionCore and CinemaCore.
Source: the user's two design-principle screenshots (17 + 10 rules) and seven design resource names. No third-party asset or paid dependency imported.

| Principle | Implementation or validation |
|---|---|
| Fewer alignment lines | Shared inset, consistent reading axis and simplified medicine directory/settings surfaces |
| Meta tags + preview image | Open Graph and Twitter metadata; original generated 1200×630 PNG |
| 24 fps or more | Performance target, not a guaranteed measurement; retain finite compositor-friendly motion, reduced-motion support, no layout animation for safety content |
| All shades the same hue | OKLCH hue tokens per appearance palette; semantic status colors exempt |
| Buttons on one line | Two-column actions where they fit; stack/wrap on compact or enlarged displays |
| Eased gradients | Multistop eased tonal transitions and OKLCH interpolation, with existing fallback |
| Slashed zeros in code | Numeric font feature on code/kbd/samp/pre where the font supports it; no change to clinical numbers |
| Fade overlaps as a group | Finite fade of decorative header orbit; never fade route content |
| Highlights stick out | Preserve distinct active indicators, focal accents and prominent safety messages |
| Use my design system | Shared DesignCore token layer loaded in both app and landing, precached |
| Keep the focus ring | Visible focus outlines including dark hero and dialog controls |
| Nothing scrolls sideways | Flexible min-width, wrapping and existing viewport regression checks; no blanket clipping |
| No thin small text | 14px minimum targeted medical/guide text; large reading mode preserved |
| Urgency in words | Existing clinically reviewed action language retained; warnings visibly prioritized |
| Full screens in svh | Stable minimum viewport heights where appropriate; dynamic max-height for sheets |
| Tint shadows on color | Hue-tinted elevation and button shadows |
| Hang the quote marks | Progressive hanging punctuation; fallback only for blockquote |
| Concentric radius | Shared outer radius minus inset for inner surfaces |
| Alpha borders | Translucent tokenized borders |
| OKLCH palettes | Progressive color tokens, fallback to existing palette |
| OKLCH gradients | Feature-detected gradient interpolation |
| Matched icon weight | Consistent stroke caps/joins, navigation weight |
| Masked edges | Decorative artwork masks, not content or focusable controls |
| Blurred icon swaps | Short optional transition for selected navigation icon only |
| Dark mode depth | Recessed surfaces, raised paper, tinted shadows |
| Dynamic viewport | Sheet bounds use dvh; stable screen minimum uses svh |
| Multiply blending | Decorative landing stage texture only |

## Inspiration bookmark list
arcoty.pe, screensdesign.com, iconly.design, bencho.dev, collectui.com, motionsites.ai, inspora.design.
These are inspiration bookmarks supplied by the user, not dependencies or licensed assets. Verify licensing before reusing any resource. This implementation uses original code and existing Nainom assets.
## Release gates
Run existing automated tests, browser widths 320/390/768/1280, focus/contrast and reduced motion checks; verify actual device performance and physical-device readability before claiming FPS or visual completion. No changes to clinical rules or user records.
