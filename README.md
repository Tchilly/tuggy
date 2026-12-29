# Tuggy – djungelns dragkamp

Ett 2.5D-spel där du drar rep mot 72 allt större motståndare i tre teman: djungeldjur, dinosaurier och elementmonster. Träna, gå upp i level, få större muskler, klä din figur och samla alla som guldtroféer.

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
- Esc backar, Enter går vidare och M stänger av eller slår på ljudet. I exe-versionen växlar F11 helskärm.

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

Nio övningar, tre per egenskap. Två spelare kan träna samtidigt på exakt samma bana.

| Ger | Övningar |
|---|---|
| Styrka: hårdare ryck | Lyft stocken, Slå på klockan, Håll vikten |
| Grepp: motståndarens ryck biter mindre | Häng i stången, Klättra i lianen, Fånga frukten |
| Uthållighet: du orkar längre | Spring på stocken, Hinderbanan, Härma trumman |

"Spring på stocken" är ett dansspel med fyra spår. Spelare 1 har A, S, W, D och spelare 2 har ←, ↓, ↑, →. Låtarna är Djungeldisko och Rymdräven, skrivna för spelet, samt chip-versioner av I bergakungens sal (Edvard Grieg) och Can-can (Jacques Offenbach), som båda är fria från upphovsrätt.

Både matcher och träning ger XP. Du får XP även när du förlorar.

### Teman

| Tema | Motståndare | Slutboss |
|---|---|---|
| 1. Djungeln | 24 djur | Elefanten |
| 2. Dinosaurierna | 24 urtidsdjur | T-Rex |
| 3. Elementmonstren | Åtta egna monsterfamiljer i tre steg | Stjärndraken |

Slå alla 24 för att öppna nästa tema. När Stjärndraken faller har du klarat spelet.

### Garderob

Välj tröja, mönster, märke, färger, byxor, frisyr, hud och pannband för varje spelare.

## Utveckling

| Kommando | Gör |
|---|---|
| `npm run dev` | Startar spelet lokalt och laddar om vid ändringar |
| `npm test` | Testar regler, balans och modeller |
| `npm run build` | Bygger webbversionen till `dist/` |
| `npm run thumbs` | Ritar om korten i motståndarlistan. Kör när en modell har ändrats |
| `npm run exe` | Bygger `release/Tuggy.exe` (på Linux kan Wine behövas) |

`dist/` och `release/` skapas av byggena och ingår inte i versionshanteringen.

### Var saker finns

| Fil | Innehåll |
|---|---|
| `src/roster.ts` | Teman och motståndare: ordning, styrka, specialattacker och läten |
| `src/progress.ts` | Levels, XP, egenskaper och sparning |
| `src/match.ts`, `src/training.ts` | Regler för matcher och träning, utan grafik |
| `src/gymnasium.ts` | Övningslistan och träningens 3D-del |
| `src/songs.ts` | Dansspelets låtar och notbanor |
| `src/game.ts` | Skärmar, kamera och spelflöde |
| `src/ui.ts`, `src/style.css` | Träningspaneler och utseende på menyer |
| `src/animals.ts`, `src/dinos.ts`, `src/monsters.ts` | Formerna för de tre temanas figurer |
| `src/anatomy.ts`, `src/parts.ts` | Gemensamma byggklossar: ben, ögon, horn, vingar |
| `src/human.ts` | Människan, frisyrer och kläder |
| `src/forge.ts`, `src/worker.ts` | Bygger 3D-nät i bakgrunden |
| `src/sdf.ts` | Gör formerna till 3D-nät med päls |
| `src/creature.ts` | Skelett, animation och den målade ytan |
| `src/jungle.ts`, `src/rope.ts`, `src/fx.ts` | Miljö, rep och partiklar |
| `src/audio.ts` | Musik och ljudeffekter |
| `desktop/` | Skalet och ikonen för exe-versionen |
| `test/` | Automatiska tester |

### Vanliga ändringar

- **Göra ett djur lättare eller svårare:** ändra `from` och `step` för temat i `src/roster.ts`, eller byt djurets dragstil. Kör sedan `npm test`, där simulerade spelare kontrollerar att alla går att klara.
- **Titta på modellerna:** starta `npm run dev` och öppna `/dev/models.html?ids=lion,trex&pose=pull`.
