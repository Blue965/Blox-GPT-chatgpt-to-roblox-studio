# Blox-GPT — Pont ChatGPT → Roblox Studio

Cette extension envoie un bloc de code Luau vers un plugin local Roblox Studio. Le plugin affiche le code et attend ta confirmation avant de créer un `Script` dans `ServerScriptService`. Il n’exécute pas le code automatiquement.

## Démarrage

1. Installe Node.js si nécessaire.
2. Double-clique sur `start-bridge.bat` et laisse la fenêtre ouverte. Le serveur écoute uniquement sur `127.0.0.1:3000`.
3. Dans Chrome, ouvre `chrome://extensions`, active le mode développeur, puis choisis **Charger l’extension non empaquetée** et sélectionne le dossier `extension` de l’archive.
4. Dans Roblox Studio, active **Allow HTTP Requests** dans **Game Settings → Security**.
5. Suis la procédure [Save plugin script de Roblox](https://create.roblox.com/docs/studio/plugins) : crée un `Script` dans `ServerStorage`, colle le contenu de `roblox-studio-plugin/ChatGPTBridge.lua`, puis choisis **Save as Local Plugin** dans le menu **Plugins**. Supprime ensuite le script de travail dans `ServerStorage`.
6. Active le bouton **Blox-GPT** dans la barre des plugins. Une fois le code reçu, vérifie-le puis clique **Insérer dans ServerScriptService**.
7. Vérifie le script créé et démarre ton test avec les commandes de test habituelles de Roblox Studio.

Le navigateur ne peut pas démarrer un processus Node directement. Le fichier batch sert donc à lancer manuellement le pont local. Pour arrêter le pont, ferme sa fenêtre. Si une ancienne version du serveur tourne déjà sur le port 3000, ferme-la avant de démarrer la nouvelle.

## Limites et sécurité

- Le pont n’écoute que sur l’ordinateur local et n’accepte les requêtes navigateur que depuis `https://chatgpt.com`.
- Un seul bloc peut être en attente à la fois. Importe-le ou ignore-le avant d’en envoyer un autre.
- Le plugin place le code comme un `Script` serveur; il ne démarre pas le test Roblox à ta place.
- Inspecte le code reçu avant de l’insérer et avant de lancer un test.
