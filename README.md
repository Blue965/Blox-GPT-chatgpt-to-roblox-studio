# Blox-GPT — Pont ChatGPT → Roblox Studio

Cette extension ajoute un bouton **Keep** à chaque bloc de code dans ChatGPT. Garde un ou plusieurs blocs, puis envoie la sélection à la file du plugin Roblox Studio. Le plugin affiche chaque bloc et attend ta confirmation avant de créer un `Script` dans `ServerScriptService`. Il n’exécute pas le code automatiquement.

## Démarrage

1. Installe Node.js si nécessaire.
2. Double-clique sur `start-bridge.bat` et laisse la fenêtre ouverte. Le serveur écoute uniquement sur `127.0.0.1:3000`.
3. Dans Chrome, ouvre `chrome://extensions`, active le mode développeur, puis choisis **Charger l’extension non empaquetée** et sélectionne le dossier `extension` de l’archive.
4. Dans Roblox Studio, active **Allow HTTP Requests** dans **Game Settings → Security**.
5. Suis la procédure [Save plugin script de Roblox](https://create.roblox.com/docs/studio/plugins) : crée un `Script` dans `ServerStorage`, colle le contenu de `roblox-studio-plugin/ChatGPTBridge.lua`, puis choisis **Save as Local Plugin** dans le menu **Plugins**. Supprime ensuite le script de travail dans `ServerStorage`.
6. Dans ChatGPT, clique sur **Keep** sous chaque bloc que tu veux conserver, puis sur **Envoyer la sélection**. Dans Studio, vérifie et insère chaque bloc séparément.
7. Vérifie le script créé et démarre ton test avec les commandes de test habituelles de Roblox Studio.

Le navigateur ne peut pas démarrer un processus Node directement. Le fichier batch sert donc à lancer manuellement le pont local. Pour arrêter le pont, ferme sa fenêtre. Si une ancienne version du serveur tourne déjà sur le port 3000, ferme-la avant de démarrer la nouvelle.

## Limites et sécurité

- Le pont n’écoute que sur l’ordinateur local et n’accepte les requêtes navigateur que depuis `https://chatgpt.com`.
- Une sélection peut contenir jusqu’à 25 blocs; la file locale peut en contenir jusqu’à 50. Les blocs de la file sont traités un par un dans Studio.
- La file est conservée en mémoire par le serveur local et est vidée si tu redémarres celui-ci.
- Le plugin place le code comme un `Script` serveur; il ne démarre pas le test Roblox à ta place.
- Inspecte le code reçu avant de l’insérer et avant de lancer un test.
