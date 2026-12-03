# Phenotype matrix overlap audit

This audit records the artwork before the subsequent layering and palette pass.

Keep Waxy and Gooey exclusive within Finish, and Crooked limbs and Hefty exclusive
within Build. The remaining conflicts look fixable in the artwork. Start with
Pungent, Icy, and the head and limb overlaps below. Those changes cover the most
pairs and preserve the breeding combinations.

**Icy × Spicy** is the strongest candidate for a new exclusion if Heat and Frost
are meant to describe one body temperature. The current artwork depicts a flame
beside the monster and an ice enclosure. A temporary render with the flame in
front of the ice made both traits easy to read. The flame still crossed the front
rim, so move it to one lower corner and leave the rim clear. That treatment
keeps the pair playable.

## Recommended paint order

The renderer emits inline SVG portraits with references to the shared sprite.
Pungent currently paints over the face and arms, Icy paints its cube over the
other traits, and Gooey's loose drops paint after Icy. Keep the strong near
outlines and break distant contours at actual overlaps. [src/monster_art.ts](../../../src/monster_art.ts),
[src/monsters.svg](../../../src/monsters.svg), [SVG 2 rendering order](https://www.w3.org/TR/SVG2/render.html#RenderingOrder)

| Back to front | What to paint there |
| --- | --- |
| Background | Yellow glow halo, followed by the rear and far side of the Icy enclosure. |
| Behind the body | Wings, horns, and the roots of spikes and arms. Paint Pungent's smaller plumes after the wings but behind the body and hands. |
| On the body | Body color and Bumpy skin marks. Layer Fuzzy fleece and Leafy chest shapes with enough space for the bumps that should remain visible. |
| Head and face | Waxy or Gooey cap, with Leafy shoots and Prickly tips in separate areas of the crown. Keep eye contours and pupils clear. Give the Quacky bill the foreground at the mouth. |
| Foreground limbs | Crooked hands and forearms or Hefty gloves. Let the coat cover their roots and keep the hands readable. |
| Outer effects | Paint the Icy front pane, rim, and reflections over the enclosed parts, including Gooey drops. Put any outside flame, scent wisp, or glow sparkle in its own corner clear of the rim and face. |

## Artwork fixes by collision

| Collision | What changes and which part goes on top |
| --- | --- |
| **Pungent with Crooked limbs, Hefty, Spicy, or Quacky** | Move Pungent behind the body and keep a short, irregular wisp projecting from the silhouette. The hands, gloves, and bill keep their outlines in front. Use the left side for the larger scent wisp when the flame occupies the right. The layer trials immediately recovered both gloves and the main flame. |
| **Pungent with Fuzzy, Waxy, Gooey, Leafy, Wide eyes, Prickly, or Yellow glow** | Open gaps in the cloud silhouette around the fleece rim, wax drip, loose drops, leaf edges, eye whites, and spike tips. Keep those contours in front of the cloud. Put glow sparks above the cloud in open space, with a light center and dark edge so they read against chartreuse. |
| **Icy with Hornless, Wingless, Leafy, Prickly, or Crooked limbs** | The opaque roof obscures horns and crown features, and the side frame reduces visible wing area. Put the far planes behind the monster. Keep a slim front rim and a clear view of the crown and wing roots. Draw both crooked hands inside the pane boundary, shortening the elbow reach slightly if needed. |
| **Icy with Waxy, Gooey, Yellow glow, or Pungent** | Place the Waxy flame where it clears the front roof line. Tuck both Gooey drops inside the lower edge and paint the pane over them. The layer trial improved the drops immediately. Move the larger one inward to keep it within the rim. Make the halo visible around the block and give it a small gold reflection or a sparkle outside one corner. Show one Pungent wisp escaping around the side while the frame stays legible. |
| **Bumpy with Fuzzy, Leafy, Waxy, or Gooey** | The fleece and lower leaves cover the belly dots. A trial putting every dot on top made them look attached to the fleece. Move two belly bumps into an exposed skin patch and paint them before the foliage or fleece. Put the forehead bump under Waxy or Gooey and let the belly bumps carry the trait. |
| **Waxy or Gooey with Wide eyes, Quacky, or Leafy** | Keep the candle cap and goo silhouette high and route a distinct drip down the outer cheek. The eyes and bill stay in front where they meet the face. The wax-over-eyes trial restored the drip and obscured an eye. Move Leafy shoots toward the shoulder or off to one side when the cap takes the crown, and preserve the lower leaves. Quacky × Gooey already reads, so preserve that pairing when editing the cap shapes. |
| **Prickly with Waxy, Leafy, or Crooked limbs** | Preserve a visible crown point and the darker body-colored flank spikes. Space the crown points around the wax or shoots. At the sides, run the crooked forearm in front of its root, leaving a gap between its angle and the nearest spike. |
| **Crooked limbs with Fuzzy, Gooey, or Leafy** | Give each limb a visible elbow and hand. Keep the root behind fleece or leaves and move the outer zigzag and hand in front of the coat edge. Put the loose Gooey drops lower and closer to the body so they clear the left hand. |
| **Spicy with Crooked limbs, Hefty, Quacky, or Yellow glow** | The large right-hand flame covers a hand, glove edge, or bill tip. Move the flame down and outward, then keep hand and bill contours above it at any remaining overlap. Put the lower glow sparkle outside the flame silhouette so it reads beside the orange. |

## Pair-by-pair results

The [phenotype matrix](../../screenshots/phenotype-matrix.webp) has 306 body cells.
I inspected the 17 baseline references and the full 17 × 17 pair grid. The
17 empty diagonal cells correspond to the single-trait references. The two halves use identical
sprite references in identical order. The table lists each of the 136 distinct
pairs once. There are **94 clear pairs, 40 that would benefit from an art pass,
and 2 existing exclusions**.

| Trait | Keep as drawn with | Adjust artwork with | Already exclusive with |
| --- | --- | --- | --- |
| Green | Hornless, Wingless, Bumpy, Fuzzy, Waxy, Gooey, Crooked limbs, Hefty, Icy, Leafy, Wide eyes, Prickly, Quacky, Spicy, Yellow glow, Pungent | — | — |
| Hornless | Wingless, Bumpy, Fuzzy, Waxy, Gooey, Crooked limbs, Hefty, Leafy, Wide eyes, Prickly, Quacky, Spicy, Yellow glow, Pungent | Icy | — |
| Wingless | Bumpy, Fuzzy, Waxy, Gooey, Crooked limbs, Hefty, Leafy, Wide eyes, Prickly, Quacky, Spicy, Yellow glow, Pungent | Icy | — |
| Bumpy | Crooked limbs, Hefty, Icy, Wide eyes, Prickly, Quacky, Spicy, Yellow glow, Pungent | Fuzzy, Waxy, Gooey, Leafy | — |
| Fuzzy | Waxy, Gooey, Hefty, Icy, Leafy, Wide eyes, Prickly, Quacky, Spicy, Yellow glow | Crooked limbs, Pungent | — |
| Waxy | Crooked limbs, Hefty, Spicy, Yellow glow | Icy, Leafy, Wide eyes, Prickly, Quacky, Pungent | Gooey |
| Gooey | Hefty, Prickly, Quacky, Spicy, Yellow glow | Crooked limbs, Icy, Leafy, Wide eyes, Pungent | — |
| Crooked limbs | Wide eyes, Quacky, Yellow glow | Icy, Leafy, Prickly, Spicy, Pungent | Hefty |
| Hefty | Icy, Leafy, Wide eyes, Prickly, Quacky, Yellow glow | Spicy, Pungent | — |
| Icy | Wide eyes, Quacky | Leafy, Prickly, Spicy, Yellow glow, Pungent | — |
| Leafy | Wide eyes, Quacky, Spicy, Yellow glow | Prickly, Pungent | — |
| Wide eyes | Prickly, Quacky, Spicy, Yellow glow | Pungent | — |
| Prickly | Quacky, Spicy, Yellow glow | Pungent | — |
| Quacky | Yellow glow | Spicy, Pungent | — |
| Spicy | — | Yellow glow, Pungent | — |
| Yellow glow | — | Pungent | — |

## Render evidence

I inspected row bands from the 1,740 × 1,672 WebP and a Chromium render with
approximately 44-pixel portraits on a dark surface. A source check matched
each pair to its mirrored cell by layer order and verified the SVG references.
I used temporary redraws to test paint order for Hefty × Pungent, Spicy × Pungent,
Icy × Gooey, Icy × Spicy, Waxy × Wide eyes, and Bumpy × Fuzzy. The findings apply
to pairs on the matrix's dominant baseline.

I used “Clarity” and “Perspective” in *A Handbook of Biological Illustration*
for contour and emphasis, and “Grouping and Reusing Elements” in *Generative
Art with JavaScript and SVG* for separating reusable layers.
