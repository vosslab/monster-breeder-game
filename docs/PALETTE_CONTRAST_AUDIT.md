# Palette contrast audit

Chromium supplied the rendered foreground and background colors from
[src/style.css](../src/style.css) in both themes. Transparent elements use their
composited backdrop. The contrast calculator applies WCAG relative luminance to
each sRGB pair. The game targets at least 5.5:1 for text and 3:1 for visible
control boundaries and keyboard focus. See [COLOR_CONTRAST_ACCESSIBILITY.md](COLOR_CONTRAST_ACCESSIBILITY.md).

Measurements cover settled text and enabled controls. The amber actions are
defined by their dark border in light mode and their amber fill in dark mode.
Offset focus rings are measured against the surface immediately surrounding
the control.

| Rendered role                                | Target | Light foreground on background         | Dark foreground on background          |
| -------------------------------------------- | ------ | -------------------------------------- | -------------------------------------- |
| Page text and utility controls               | 5.5:1  | `#30253b` on `#fff9f0`, 13.80:1 (PASS) | `#f6f0fa` on `#211827`, 15.32:1 (PASS) |
| Panel text                                   | 5.5:1  | `#30253b` on `#fffdf8`, 14.21:1 (PASS) | `#f6f0fa` on `#2c2135`, 13.64:1 (PASS) |
| Raised card text                             | 5.5:1  | `#30253b` on `#ffffff`, 14.45:1 (PASS) | `#f6f0fa` on `#36293f`, 12.14:1 (PASS) |
| Raised card secondary text                   | 5.5:1  | `#655a6d` on `#ffffff`, 6.49:1 (PASS)  | `#d1c3d8` on `#36293f`, 8.09:1 (PASS)  |
| Panel secondary text                         | 5.5:1  | `#655a6d` on `#fffdf8`, 6.38:1 (PASS)  | `#d1c3d8` on `#2c2135`, 9.09:1 (PASS)  |
| Header text                                  | 5.5:1  | `#ffffff` on `#48246b`, 12.07:1 (PASS) | `#211827` on `#b383da`, 5.86:1 (PASS)  |
| Header score line                            | 5.5:1  | `#ffffff` on `#48246b`, 12.07:1 (PASS) | `#211827` on `#b383da`, 5.86:1 (PASS)  |
| Scorecard contract text                      | 5.5:1  | `#30253b` on `#e9ded5`, 10.92:1 (PASS) | `#f6f0fa` on `#49394e`, 9.48:1 (PASS)  |
| Utility border against page                  | 3:1    | `#8b7f91` on `#fff9f0`, 3.62:1 (PASS)  | `#c8b8d0` on `#211827`, 9.16:1 (PASS)  |
| Utility focus against page                   | 3:1    | `#004e9c` on `#fff9f0`, 7.81:1 (PASS)  | `#95ddff` on `#211827`, 11.48:1 (PASS) |
| Parent card border against panel             | 3:1    | `#8b7f91` on `#fffdf8`, 3.73:1 (PASS)  | `#c8b8d0` on `#2c2135`, 8.16:1 (PASS)  |
| Parent card border against raised fill       | 3:1    | `#8b7f91` on `#ffffff`, 3.79:1 (PASS)  | `#c8b8d0` on `#36293f`, 7.26:1 (PASS)  |
| Selected family text                         | 5.5:1  | `#ffffff` on `#006b65`, 6.38:1 (PASS)  | `#102927` on `#71d7cf`, 9.00:1 (PASS)  |
| Selected family fill against panel           | 3:1    | `#006b65` on `#fffdf8`, 6.28:1 (PASS)  | `#71d7cf` on `#2c2135`, 8.96:1 (PASS)  |
| Locked parent name and odds                  | 5.5:1  | `#30253b` on `#e9ded5`, 10.92:1 (PASS) | `#f6f0fa` on `#49394e`, 9.48:1 (PASS)  |
| Family focus against panel                   | 3:1    | `#004e9c` on `#fffdf8`, 8.04:1 (PASS)  | `#95ddff` on `#2c2135`, 10.22:1 (PASS) |
| Hatch action label                           | 5.5:1  | `#352100` on `#ffd166`, 10.64:1 (PASS) | `#352100` on `#ffd166`, 10.64:1 (PASS) |
| Hatch button boundary against panel          | 3:1    | `#352100` on `#fffdf8`, 15.09:1 (PASS) | `#ffd166` on `#2c2135`, 10.58:1 (PASS) |
| Gene selector text                           | 5.5:1  | `#30253b` on `#fffdf8`, 14.21:1 (PASS) | `#f6f0fa` on `#2c2135`, 13.64:1 (PASS) |
| Gene selector focus against comparison panel | 3:1    | `#004e9c` on `#ffffff`, 8.17:1 (PASS)  | `#95ddff` on `#36293f`, 9.10:1 (PASS)  |
| Held offspring label                         | 5.5:1  | `#ffffff` on `#006b65`, 6.38:1 (PASS)  | `#102927` on `#71d7cf`, 9.00:1 (PASS)  |
| Opening match badge                          | 5.5:1  | `#165e3c` on `#ffffff`, 7.78:1 (PASS)  | `#b6f5cf` on `#36293f`, 10.97:1 (PASS) |
| Hold button border against raised card       | 3:1    | `#006b65` on `#ffffff`, 6.38:1 (PASS)  | `#71d7cf` on `#36293f`, 7.97:1 (PASS)  |
| Score action label                           | 5.5:1  | `#352100` on `#ffd166`, 10.64:1 (PASS) | `#352100` on `#ffd166`, 10.64:1 (PASS) |
| Score button boundary against contract       | 3:1    | `#352100` on `#e9ded5`, 11.60:1 (PASS) | `#ffd166` on `#49394e`, 7.36:1 (PASS)  |
| Score focus against contract                 | 3:1    | `#004e9c` on `#e9ded5`, 6.18:1 (PASS)  | `#95ddff` on `#49394e`, 7.11:1 (PASS)  |
| Reset dialog text                            | 5.5:1  | `#30253b` on `#fffdf8`, 14.21:1 (PASS) | `#f6f0fa` on `#2c2135`, 13.64:1 (PASS) |
| Reset dialog control border                  | 3:1    | `#8b7f91` on `#fffdf8`, 3.73:1 (PASS)  | `#c8b8d0` on `#2c2135`, 8.16:1 (PASS)  |
| Reset dialog focus against dialog fill       | 3:1    | `#004e9c` on `#fffdf8`, 8.04:1 (PASS)  | `#95ddff` on `#2c2135`, 10.22:1 (PASS) |
| Game status message                          | 5.5:1  | `#165e3c` on `#fff9f0`, 7.43:1 (PASS)  | `#b6f5cf` on `#211827`, 13.84:1 (PASS) |
