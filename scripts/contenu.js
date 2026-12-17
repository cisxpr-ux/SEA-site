// Les réglages du site et les textes que ses scripts affichent
const REGLAGES = {
  "adresse": "cisxpr@gmail.com",
  "whatsapp": ""
};
const CONTENU = {
  "sonde": {
    "signes": "01SEA~<>{}[]/=+*:;",
    "lettres": [
      "images/lettre-s.webp",
      "images/lettre-e.webp",
      "images/lettre-a.webp"
    ]
  },
  "tour": {
    "mondes": [
      {
        "image": "images/projets/cab-pc.webp",
        "coque": "#4a4d72",
        "texte": "#44527a",
        "stickers": "images/stickers/cab.webp"
      },
      {
        "image": "images/projets/prix-eclair-pc.webp",
        "coque": "#e9c6ce",
        "texte": "#a8485f",
        "stickers": "images/stickers/prix-eclair.webp"
      },
      {
        "image": "images/projets/dinislam-pc.webp",
        "coque": "#e4e08c",
        "texte": "#7c7a10",
        "stickers": "images/stickers/dinislam.webp"
      },
      {
        "image": "images/projets/wokp-pc.webp",
        "coque": "#c9cacd",
        "texte": "#4d5f65",
        "stickers": "images/stickers/wokp.webp"
      }
    ]
  },
  "eau": {
    "images": [
      {
        "photo": "serveur",
        "eau": "images/serveur-eau.webp",
        "courant": "images/serveur-courant.webp",
        "cadre": [
          764,
          176,
          608,
          548
        ]
      },
      {
        "photo": "serveur-debout",
        "eau": "images/serveur-debout-eau.webp",
        "courant": "images/serveur-debout-courant.webp",
        "cadre": [
          360,
          484,
          620,
          568
        ]
      },
      {
        "photo": "serveur-nacre",
        "eau": "images/serveur-nacre-eau.webp",
        "courant": "images/serveur-nacre-courant.webp",
        "cadre": [
          776,
          184,
          452,
          476
        ]
      },
      {
        "photo": "serveur-nacre-debout",
        "eau": "images/serveur-nacre-debout-eau.webp",
        "courant": "images/serveur-nacre-debout-courant.webp",
        "cadre": [
          316,
          448,
          568,
          588
        ]
      },
      {
        "photo": "serveur-chrome",
        "eau": "images/serveur-chrome-eau.webp",
        "courant": "images/serveur-chrome-courant.webp",
        "cadre": [
          792,
          236,
          412,
          428
        ]
      },
      {
        "photo": "serveur-chrome-debout",
        "eau": "images/serveur-chrome-debout-eau.webp",
        "courant": "images/serveur-chrome-debout-courant.webp",
        "cadre": [
          368,
          492,
          456,
          476
        ]
      }
    ]
  },
  "maquette": {
    "titre": "Ta page d'accueil <em>en maquette, offerte.</em>",
    "phrase": "Cinq questions, une minute. Je dessine le haut de ta page d'accueil et je te l'envoie.",
    "questions": [
      {
        "cle": "Activité",
        "titre": "Tu fais quoi, toi ?",
        "choix": [
          [
            "boutique",
            "Je tiens un commerce",
            "Boutique, restaurant, salon"
          ],
          [
            "reglages",
            "Je suis artisan",
            "Dépannage, travaux, atelier"
          ],
          [
            "gens",
            "J'accompagne des gens",
            "Coach, formateur, praticien"
          ],
          [
            "drapeau",
            "Je me lance",
            "Tout commence maintenant"
          ]
        ]
      },
      {
        "cle": "Site actuel",
        "titre": "Ton site, il en est où ?",
        "choix": [
          [
            "plus",
            "Je pars de zéro"
          ],
          [
            "retablir",
            "J'en ai un, il est à refaire"
          ],
          [
            "courbe",
            "Il tourne, je veux passer un cap"
          ]
        ]
      },
      {
        "cle": "Objectif",
        "titre": "Il doit t'apporter quoi ?",
        "choix": [
          [
            "telephone",
            "Des appels et des demandes"
          ],
          [
            "calendrier",
            "Des rendez-vous"
          ],
          [
            "panier",
            "Des ventes en ligne"
          ],
          [
            "oeil",
            "De la visibilité"
          ]
        ]
      },
      {
        "cle": "Style",
        "titre": "Quel style te ressemble ?",
        "choix": [
          [
            "forme",
            "Épuré"
          ],
          [
            "maison",
            "Chaleureux"
          ],
          [
            "palette",
            "Coloré"
          ],
          [
            "etoile",
            "Haut de gamme"
          ]
        ]
      },
      {
        "cle": "Échéance",
        "titre": "Tu le veux pour quand ?",
        "choix": [
          [
            "envoyer",
            "Le plus tôt possible"
          ],
          [
            "calendrier",
            "Dans les prochains mois"
          ],
          [
            "horloge",
            "Je me renseigne"
          ]
        ]
      }
    ]
  }
};
const LOURDES = {
  "tour": {
    "scripts": [
      "trois",
      "ordinateur",
      "formes",
      "monde",
      "tour"
    ],
    "images": [
      "images/projets/wokp-pc.webp",
      "images/projets/dinislam-pc.webp",
      "images/projets/cab-pc.webp",
      "images/projets/prix-eclair-pc.webp",
      "images/stickers/cab.webp",
      "images/stickers/prix-eclair.webp",
      "images/stickers/dinislam.webp",
      "images/stickers/wokp.webp",
      "images/stickers/logo-fiches-produit.webp",
      "images/stickers/logo-photo.webp",
      "images/stickers/logo-bibliotheque.webp",
      "images/stickers/logo-shok.webp"
    ]
  },
  "soie": {
    "scripts": [
      "soie"
    ],
    "images": [
      "images/soie/gant.webp",
      "images/soie/nuit-haute.webp",
      "images/soie/nuit-large.webp",
      "images/cartes/cab.webp",
      "images/cartes/prix-eclair.webp",
      "images/cartes/dinislam.webp",
      "images/cartes/wokp.webp"
    ]
  },
  "ballon": {
    "scripts": [
      "cordelette",
      "volume",
      "ballon"
    ],
    "images": [
      "images/ballon/boucle-d.webp",
      "images/ballon/boucle-g.webp",
      "images/ballon/coeur-noeud.webp",
      "images/ballon/coeur.webp",
      "images/ballon/coffret-allume.webp",
      "images/ballon/coffret-nu.webp",
      "images/ballon/coffret-ouvert.webp",
      "images/ballon/coffret.webp",
      "images/ballon/cordelette-corail.webp",
      "images/ballon/cordelette-mer.webp",
      "images/ballon/cordelette-nacre.webp",
      "images/ballon/cordelette-or.webp",
      "images/ballon/couvercle.webp",
      "images/ballon/etoile.webp",
      "images/ballon/pan-d.webp",
      "images/ballon/pan-g.webp",
      "images/ballon/rond.webp",
      "images/ballon/ruban-a.webp",
      "images/ballon/ruban-b.webp",
      "images/ballon/s-argent.webp",
      "images/ballon/s-mer.webp",
      "images/ballon/s-or.webp",
      "images/ballon/s-rose.webp"
    ]
  }
};
