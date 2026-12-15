# Site de Thomas Steinmann — écologie physique des insectes (IRBI)

Site statique en HTML / CSS / JavaScript, sans dépendance ni étape de compilation.

## Arborescence
- `index.html` : toutes les pages (navigation par ancres `#/recherche`, `#/irbi`, `#/plateforme`, `#/publications`, `#/diffusion`, `#/galerie`, `#/contact`)
- `css/style.css` : styles (palette bleu pétrole #0D3B45 / ambre #E0A33A)
- `js/data.js` : **publications et légendes de la galerie** — c'est ici qu'on ajoute une référence
- `js/main.js` : navigation, simulation d'ondes (gerris), démonstration PIV, recherche dans les publications, export BibTeX, visionneuse
- `img/`, `video/` : médias optimisés (WebP, MP4 H.264)

## Ajouter une publication
Ajouter une ligne dans `PUBS` (js/data.js) :
`{y:2027,type:"article",theme:"eau",title:"…",authors:"Steinmann, T.; …",venue:"…",vol:"",num:"",pages:"",doi:""}`
Thèmes : air, eau, odeur, predation, methode. Types : article, chapitre, these, communication.

## Mise en ligne
Copier le dossier tel quel sur n'importe quel hébergement statique (GitHub Pages, serveur de l'université…). Ouvrir `index.html` directement fonctionne aussi en local.

## À vérifier avant publication
- Intitulé exact du poste (ingénieur de recherche / ingénieur d'études)
- Auteurs complets des 3 communications et du chapitre 2014 « Laser-based optical methods… »
- Crédits des figures composites
