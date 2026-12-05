# Knjigotražilica

Jedna stranica za pretragu legalnih izvora knjiga: javno dobro (Gutenberg, Wikizvor…),
knjižnični katalozi (NSK, BUKINET, COBISS+ BiH/SRB/CG/SLO, WorldCat) i otvoreni pristup
(DOAB, OAPEN, Hrčak, arXiv…). Stranica samo otvara pretragu na stranici izvora; ništa ne
preuzima i nema backend.

## Objava na GitHub Pages

1. Napravi javni repozitorij (npr. `knjigotrazilica`) i pushaj ovu mapu.
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
3. Nakon minute stranica je na `https://<korisnik>.github.io/knjigotrazilica/`.

Dodavanje izvora: u `index.html` uredi niz `DRAWERS` (svaki izvor ima `n` naziv,
`w` opis, `t` oznake i `u` funkciju koja od upita složi URL pretrage, ili `h` za običan link).
