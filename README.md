# Tuggy – djungelns dragkamp

Ett 2.5D-spel där du drar rep mot allt större djur, från en mus till en T-Rex. Träna, gå upp i level, få större muskler och samla djuren som guldtroféer.

En eller två spelare på samma tangentbord. Byggt med Three.js, TypeScript och Vite. Alla modeller, ytor och ljud skapas i kod.

## Spela

**Windows, utan installation:** [ladda ner Tuggy.exe](https://github.com/Tchilly/tuggy/releases/latest/download/Tuggy.exe), lägg den på datorn eller ett USB-minne och dubbelklicka. Levels och troféer sparas i mappen `Tuggy-sparning` bredvid filen. Filen är inte signerad, så Windows kan varna första gången: välj **Mer information** och sedan **Kör ändå**.

**I webbläsaren:** kräver [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Öppna adressen som visas i terminalen. Sparningen hör ihop med webbläsaren och adressen, så använd samma port varje gång.

## Kontroller

| | Dra (växla snabbt) | Håll emot | Hiv! |
|---|---|---|---|
| Spelare 1 | A / D | S | W |
| Spelare 2 | ← / → | ↓ | ↑ |

- Den som spelar ensam kan använda båda uppsättningarna.
- Esc backar och Enter går vidare. I exe-versionen växlar F11 helskärm.

## Så funkar det

- **Dra:** växla mellan vänster och höger. Samma tangent två gånger i rad ger ingen kraft.
- **Ork:** tar slut när du spammar och kommer tillbaka när du vilar eller håller emot.
- **Håll emot:** djuret varnar innan det rycker till. Håll emot under rycket, så blir det trött längre efteråt.
- **Hiv!:** när adrenalinet är fullt får du extra kraft i två sekunder.
- **Vinst:** dra motståndaren i lergropen. Efter 60 sekunder vinner den som ligger bäst till.

### Lägen

| Läge | Spelare | |
|---|---|---|
| Dra mot djuren | 1 | Slå ett djur för att låsa upp nästa |
| Dra tillsammans | 2 | Båda i samma rep mot djuren |
| Duell | 2 | Mot varann, med egna kroppar eller lika starka |
| Mot datorn | 1 | Djungel-Janne, tre svårighetsgrader |

### Träning

| Övning | Ger | Gör så här |
|---|---|---|
| Lyft stocken | Styrka: hårdare ryck | Spamma vänster och höger |
| Häng i stången | Grepp: motståndarens ryck biter mindre | Parera vinden och stanna i mitten |
| Spring på stocken | Uthållighet: du orkar längre | Tryck när bollen är i ringen |

Både matcher och träning ger XP. Du får XP även när du förlorar.

### Djuren

Mus, groda, papegoja, apa, vildsvin, jaguar, krokodil, lejon, gorilla, flodhäst, noshörning, elefant, T-Rex.

## Utveckling

| Kommando | Gör |
|---|---|
| `npm run dev` | Startar spelet lokalt och laddar om vid ändringar |
| `npm test` | Testar regler, balans och modeller |
| `npm run build` | Bygger webbversionen till `dist/` |
| `npm run exe` | Bygger `release/Tuggy.exe` (på Linux kan Wine behövas) |

`dist/` och `release/` skapas av byggena och ingår inte i versionshanteringen.

### Var saker finns

| Fil | Innehåll |
|---|---|
| `src/roster.ts` | Djuren: ordning, styrka, specialattacker och läten |
| `src/progress.ts` | Levels, XP, egenskaper och sparning |
| `src/match.ts`, `src/training.ts` | Regler för matcher och träning, utan grafik |
| `src/game.ts` | Skärmar, kamera och spelflöde |
| `src/ui.ts`, `src/style.css` | Träningspaneler och utseende på menyer |
| `src/animals.ts`, `src/human.ts`, `src/parts.ts` | Formerna för djur, människor, ögon och tänder |
| `src/sdf.ts` | Gör formerna till 3D-nät med päls |
| `src/creature.ts` | Skelett, animation och den målade ytan |
| `src/jungle.ts`, `src/rope.ts`, `src/fx.ts` | Miljö, rep och partiklar |
| `src/audio.ts` | Musik och ljudeffekter |
| `desktop/` | Skalet och ikonen för exe-versionen |
| `test/` | Automatiska tester |

### Vanliga ändringar

- **Göra ett djur lättare eller svårare:** ändra `strength` i `src/roster.ts`. Kör sedan `npm test`, där simulerade spelare kontrollerar att alla djur går att klara.
- **Titta på modellerna:** starta `npm run dev` och öppna `/dev/models.html?ids=lion,trex&pose=pull`.
