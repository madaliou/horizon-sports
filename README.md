# Horizon Sports

Socle Next.js du complexe et vitrine publique. Les tarifs, horaires et coordonnées s’affichent seulement s’ils sont enregistrés.

La vitrine est en français à la racine et en anglais sous `/en`. Les textes d’interface sont dans `src/i18n/dictionaries`. Les textes saisis dans l’administration ont une version française et une version anglaise ; une version anglaise vide reprend le français.

## Lancer en local

MySQL 8 tourne dans Docker sur le port 3310 :

```bash
docker start horizon-mysql
```

Puis :

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Le seed crée un super-admin avec `ADMIN_EMAIL` et `ADMIN_PASSWORD`.
