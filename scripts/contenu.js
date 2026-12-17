// Les réglages du site et les textes que ses scripts affichent
const REGLAGES = {
  "adresse": "cisxpr@gmail.com",
  "whatsapp": ""
};
const CONTENU = {
  "sonde": {
    "signes": "01SEA~<>{}[]/=+*:;"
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
          708,
          152,
          804,
          744
        ]
      },
      {
        "photo": "serveur-debout",
        "eau": "images/serveur-debout-eau.webp",
        "courant": "images/serveur-debout-courant.webp",
        "cadre": [
          320,
          464,
          740,
          688
        ]
      },
      {
        "photo": "serveur-nacre",
        "eau": "images/serveur-nacre-eau.webp",
        "courant": "images/serveur-nacre-courant.webp",
        "cadre": [
          720,
          112,
          568,
          592
        ]
      },
      {
        "photo": "serveur-nacre-debout",
        "eau": "images/serveur-nacre-debout-eau.webp",
        "courant": "images/serveur-nacre-debout-courant.webp",
        "cadre": [
          312,
          440,
          588,
          612
        ]
      },
      {
        "photo": "serveur-chrome",
        "eau": "images/serveur-chrome-eau.webp",
        "courant": "images/serveur-chrome-courant.webp",
        "cadre": [
          704,
          108,
          588,
          620
        ]
      },
      {
        "photo": "serveur-chrome-debout",
        "eau": "images/serveur-chrome-debout-eau.webp",
        "courant": "images/serveur-chrome-debout-courant.webp",
        "cadre": [
          328,
          468,
          536,
          564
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
      "matrice",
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
      "matrice",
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
      "images/ballon/coeur.webp",
      "images/ballon/coffret-allume.webp",
      "images/ballon/coffret.webp",
      "images/ballon/cordelette-corail.webp",
      "images/ballon/cordelette-mer.webp",
      "images/ballon/cordelette-nacre.webp",
      "images/ballon/cordelette-or.webp",
      "images/ballon/etoile.webp",
      "images/ballon/rond.webp",
      "images/ballon/s-argent.webp",
      "images/ballon/s-mer.webp",
      "images/ballon/s-or.webp",
      "images/ballon/s-rose.webp"
    ]
  }
};
