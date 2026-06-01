# 🪷 Charte Graphique — Buddhachannel

## Identité Visuelle

### Logo
Le logo Buddhachannel est une **flamme/lotus orange** à l'intérieur d'un **cercle bordeaux** avec deux points décoratifs. Il symbolise l'éveil, la flamme de la connaissance et le lotus de la pureté.

### Palette de couleurs

| Nom | Hex | Usage |
|-----|-----|-------|
| **Orange** | `#F7941D` | Couleur primaire — CTA, liens, accents, headers actifs |
| **Orange foncé** | `#E67E00` | Hover des éléments orange |
| **Orange clair** | `#FFAB40` | Accents subtils, badges |
| **Bordeaux** | `#8B2020` | Couleur secondaire — headers premium, titres éditoriaux |
| **Bordeaux hover** | `#A63030` | Hover des éléments bordeaux |
| **Or** | `#DCC890` | Plateforme 3D — ombres, bordures |
| **Or clair** | `#FBEBC2` | Fonds de cartes, fond plateforme |
| **Crème** | `#FDF8EE` | Fond de la modale focus |
| **Texte principal** | `#4A3D28` | Titres, headers |
| **Texte body** | `#4A4A4A` | Corps de texte |
| **Texte muted** | `#999999` | Métadonnées, dates, légendes |

### Typographie

| Usage | Font | Poids | Taille |
|-------|------|-------|--------|
| **Titres / Display** | Outfit | 700–800 | 18px–32px |
| **Headers de cartes** | Inter | 700 | clamp(11px, 5cqmin, 15px) |
| **Corps de texte** | Inter | 400 | clamp(9px, 4cqmin, 14px) |
| **Métadonnées** | Inter | 500 | 10px–11px |
| **Boutons / CTA** | Inter | 600–700 | 12px–14px |

### Principes de design

1. **Chaleur & Spiritualité** — Palette chaude (or, orange, bordeaux) évoquant la tradition bouddhiste
2. **Modernité 3D** — Interface isométrique premium avec profondeur et ombres réalistes
3. **Hiérarchie claire** — Les contenus importants (éditorial) sont visuellement dominants
4. **Micro-animations** — Transitions fluides, hover effects subtils, entrées staggerées
5. **Lisibilité** — Contrastes suffisants, tailles de police adaptatives (container queries)

### Gradients standards

```css
/* Header Éditorial */
linear-gradient(135deg, var(--bc-bordeaux), var(--bc-bordeaux-hover))

/* Header Don / CTA */
linear-gradient(135deg, var(--bc-orange), var(--bc-orange-hover))

/* Header Standard (neutre) */
linear-gradient(to bottom, var(--bc-gold-lighter), var(--bc-gold-light))

/* Fond de carte */
linear-gradient(165deg, var(--bc-bg-card) 0%, var(--bc-bg-card-end) 100%)

/* Bouton principal */
linear-gradient(to right, var(--bc-orange), var(--bc-orange-hover))
```

### Espacements

- Padding card header : `5px 8px 5px 10px`
- Padding card content : `12px`
- Margin card content : `0 8px 8px 8px`
- Gap entre éléments de liste : `4px`
- Gap des cartes (mobile) : `20px`

### Ombres

Les cartes utilisent une technique d'extrusion 3D via `box-shadow` multiples pour simuler l'épaisseur du « plateau de jeu ».

```css
/* Carte au repos */
box-shadow: 0 8px 0 var(--bc-gold-deep),
            0 10px 0 #c9b078,
            0 16px 28px rgba(0,0,0,0.18);

/* Carte en drag */
box-shadow: 0 4px 0 #c2b077,
            0 5px 0 #b8a66d,
            0 8px 16px rgba(0,0,0,0.18);
```
