# Music Tagger (interface)

Interface React de Music Tagger : liste des titres et de leurs correspondances
Discogs, édition des tags, gestion des playlists, historique des traitements et
blind test (solo ou multijoueur).

Elle a besoin du serveur `yojimbo94/music_tagger`, dans un dépôt séparé. Commencer
par installer ce serveur en suivant son README.

## Lancer en local

Prérequis : Node.js 20.19 ou plus récent (version 22.12 minimum pour Node 22).

```bash
git clone https://github.com/yojimbo94/music_tagger_frontend.git
cd music_tagger_frontend
npm ci
npm run dev        # http://localhost:5173
```

Se connecter avec le compte admin créé lors de l'installation du serveur.

L'interface appelle `http://127.0.0.1:5000` par défaut. Pour utiliser un autre
serveur, créer un fichier `.env.local` (ignoré par git) :

```
VITE_API_URL=https://adresse-du-serveur
```

Le serveur doit autoriser l'adresse de l'interface dans sa variable `CORS_ORIGINS`.
`http://localhost:5173` l'est déjà par défaut.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run lint` | vérification du code |
| `npm run build` | version de production, dans `dist/` |
| `npm run preview` | affiche la version de production en local |

## Organisation du code

| Dossier | Contenu |
|---|---|
| `src/api/client.js` | tous les appels au serveur et le renouvellement de session |
| `src/components/` | écrans et composants ; le blind test est dans `blindtest/` |
| `src/context/` | session de l'utilisateur, notifications, traitement en cours |
| `src/hooks/` | Socket.IO et lecteurs Spotify / YouTube |

## Mise en ligne

**Chaque push sur `main` publie le site** sur GitHub Pages
(`.github/workflows/deploy.yml`). Pour une nouvelle installation :

1. **Settings > Pages > Source** : choisir *GitHub Actions*.
2. **Settings > Secrets and variables > Actions > Variables** : créer `VITE_API_URL`
   avec l'adresse publique du serveur.
3. Ajouter `https://<utilisateur>.github.io` à `CORS_ORIGINS` côté serveur.

Si le dépôt porte un autre nom, modifier `base` dans `vite.config.js` : le site est
servi sous `/<nom_du_depot>/`.
