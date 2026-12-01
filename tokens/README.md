# Design tokens

The tokens in this folder come from the variables in the Figma **Library** file. Figma is the source of truth: change a value there, re-export, then rebuild.

## Files

| File | Figma collection | Tier |
| --- | --- | --- |
| `src/primitives.json` | Primitives | Primitive: raw colors and type scale. Don't use directly in components. |
| `src/color.light.json` | Color (Light) | Semantic: `background/*`, `surface/*`, `content/*`, `border/*`, `agenda/*` |
| `src/dimensions.json` | Dimensions | Semantic: `space/*`, `radius/*` |
| `src/typography.baseline.json` | Typography (Baseline) | Semantic: one group per text style |
| `src/typography.extra-large.json` | Typography (Extra Large (Accessibility)) | Same names, larger sizes |
| `src/effects.json` | Effects | Semantic: `elevation/*` shadow parts |
| `build/tokens.css` | Generated | Do not edit |

The source files use the [W3C Design Tokens (DTCG)](https://www.designtokens.org/) format. Token paths match the Figma variable names, with `/` replaced by `.` in references and `-` in CSS (`content/base/primary` → `--content-base-primary`).

The Figma-only `Range slider` collection (`start-offset`, `range-width`) is not exported. In code, handle positions are calculated from the start, end and step values.

## Build

```sh
npm install
npm run tokens
```

This writes `build/tokens.css`:

- `:root` holds every token, with typography in the Baseline mode. Semantic tokens reference primitives with `var()`, so the tiers stay visible.
- `[data-text-size="extra-large"]` overrides the typography tokens with the Extra Large (Accessibility) values for that subtree.

## Notes

- Dimensions stay in `px` (no rem conversion) so they match Figma 1:1 and map to `pt` on iOS.
- Font weights are numbers (`Demi` → 600). The original Figma style name is kept in `$extensions["com.figma"].fontStyle`.
- Five colors in Figma are a primitive with opacity applied (for example `background/overlay/secondary` = `blue/20` at 30%). DTCG can't express that as a reference, so these use the resolved color with alpha, and the original reference and opacity are kept in `$extensions["com.figma"]`.
- Adding iOS later means adding a Swift platform to `build.mjs`; the source files don't change.
