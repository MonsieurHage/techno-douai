# Comptes, sauvegarde et classement en ligne avec Supabase

Par défaut, Techno Douai enregistre les comptes **dans le navigateur** de chaque joueur (rien à configurer). Pour que les élèves retrouvent leur progression **sur n’importe quel ordinateur** et pour avoir un **classement commun**, branche le jeu sur [Supabase](https://supabase.com) (offre gratuite suffisante pour une classe ou un collège). Compte 10 minutes.

> ℹ️ Le script SQL et les appels du jeu ont été vérifiés avec une **simulation** de l’API Supabase (tests automatiques), pas contre un vrai projet Supabase : fais un essai complet (inscription, déconnexion, reconnexion) avant de donner l’adresse aux élèves.

## Ce que le jeu stocke

| Donnée | Où | Visible par |
|---|---|---|
| Pseudo + mot de passe | Supabase Auth (mot de passe haché par Supabase, jamais visible) | personne d’autre que le joueur (connexion) |
| Sauvegarde : XP, score, niveau, carnet de compétences, matériaux, position… | table `saves` (une ligne par joueur) | **le joueur seul** (sécurité au niveau des lignes, RLS) |
| Pseudo, niveau scolaire, score | vue `leaderboard` | tous les joueurs (classement) |

Aucune adresse e-mail réelle n’est demandée : le jeu fabrique en interne l’identifiant `pseudo@joueurs.techno-douai.app` (voir « Dépannage »). Conseille aux élèves un pseudo qui **n’est pas leur vrai nom**.

## Mise en place

### 1. Créer le projet
1. Crée un compte sur supabase.com puis **New project** (choisis une région européenne, par exemple Paris ou Francfort, et note le mot de passe de la base).
2. Attends la fin de la création (1 à 2 minutes).

### 2. Autoriser l’inscription sans e-mail de confirmation
**Authentication → Sign In / Providers → Email** (le libellé varie un peu selon la version du tableau de bord) :
- le fournisseur **Email** doit être activé ;
- désactive **Confirm email** (sinon les élèves ne pourraient pas se connecter : ils n’ont pas d’adresse réelle).

### 3. Créer la table, la sécurité et le classement
**SQL Editor → New query**, colle tout ce qui suit, puis **Run** (le script peut être relancé sans danger) :

```sql
-- Une ligne de sauvegarde par joueur
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pseudo  text not null check (char_length(pseudo) between 3 and 16),
  niveau  text not null default '5e' check (niveau in ('5e', '4e', '3e')),
  score   integer not null default 0,
  data    jsonb not null default '{}'::jsonb,
  updated timestamptz not null default now()
);

-- Sécurité au niveau des lignes : chacun ne voit et ne modifie que SA ligne
alter table public.saves enable row level security;

drop policy if exists "saves_select_own" on public.saves;
drop policy if exists "saves_insert_own" on public.saves;
drop policy if exists "saves_update_own" on public.saves;

create policy "saves_select_own" on public.saves for select to authenticated
  using (auth.uid() = user_id);
create policy "saves_insert_own" on public.saves for insert to authenticated
  with check (auth.uid() = user_id);
create policy "saves_update_own" on public.saves for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Classement public : pseudo, niveau et score UNIQUEMENT
create or replace view public.leaderboard as
  select pseudo, niveau, score from public.saves order by score desc limit 100;

grant select on public.leaderboard to anon, authenticated;
grant select, insert, update on public.saves to authenticated;
```

La vue `leaderboard` s’exécute avec les droits de son propriétaire : c’est voulu, elle permet de lire ces trois colonnes sans ouvrir la table `saves`. L’analyseur de sécurité de Supabase peut la signaler (« Security Definer View ») : tu peux ignorer cet avertissement, la vue n’expose rien d’autre.

### 4. Relever l’adresse et la clé du projet
**Project Settings → API** (ou *Data API* / *API Keys*) : copie
- **Project URL** (`https://xxxxxxxx.supabase.co`) ;
- la clé **anon public** (ou « publishable »). ⚠ **Jamais** la clé `service_role` / « secret » : elle donne tous les droits et ne doit jamais figurer dans le dépôt.

### 5. Brancher le jeu
Dans `js/config.js`, section `backend` :

```js
backend: {
  type: 'supabase',
  supabaseUrl: 'https://xxxxxxxx.supabase.co',
  supabaseKey: 'ta-clé-anon-publique',
  emailDomain: 'joueurs.techno-douai.app'
}
```

Commite et pousse : GitHub Pages republie le jeu. L’écran de connexion affiche alors « 🌐 Comptes et classement en ligne ». La clé « anon » est faite pour être publique : c’est la sécurité au niveau des lignes (étape 3) qui protège les données.

### 6. Vérifier
Crée un compte dans le jeu, joue un peu, recharge la page, déconnecte-toi, reconnecte-toi : la progression doit revenir. Dans Supabase, **Table Editor → saves** montre la ligne du joueur ; l’onglet **Classement** du jeu (Échap) liste les meilleurs scores.

## Dépannage

| Message ou symptôme | Cause probable | Solution |
|---|---|---|
| « Compte non confirmé… » | « Confirm email » est resté activé | Étape 2 |
| « Email address … is invalid » ou « email not authorized » | Supabase refuse l’adresse fabriquée (domaine jugé invalide) ou limite l’envoi d’e-mails (fournisseur par défaut) | Remplace `emailDomain` par un domaine que tu possèdes (aucun e-mail n’est envoyé) ; vérifie que « Confirm email » est désactivé ; en dernier recours, configure un SMTP personnalisé (Authentication → SMTP Settings) |
| « Trop de tentatives… » | Limite d’inscriptions / connexions par adresse IP (toute une classe partage la même) | Authentication → Rate Limits : augmente les limites pour la séance |
| « Serveur injoignable… » | Pas de connexion, ou URL du projet erronée | Vérifie `supabaseUrl` |
| Connexion possible mais progression non sauvegardée | Script SQL non exécuté, ou clé erronée | Refais l’étape 3 ; regarde la console du navigateur (F12 → Réseau : les appels `saves` doivent répondre 200/201) |
| Classement vide | Vue ou droits manquants (`grant select on public.leaderboard…`) | Relance le script de l’étape 3 |
| Un joueur oublie son mot de passe | Pas d’e-mail de réinitialisation (il n’y a pas d’adresse réelle) | Authentication → Users : supprime ou réinitialise le compte à la main |

## Remarques

- Les scores sont calculés dans le navigateur : un joueur averti peut les modifier. Pour un usage en classe, c’est sans conséquence ; pour une compétition, il faudrait valider les scores côté serveur (fonction SQL ou Edge Function).
- Pour effacer un joueur : Authentication → Users → supprimer ; sa ligne `saves` disparaît avec lui (`on delete cascade`).
- Données personnelles : le jeu ne collecte ni nom ni e-mail réel. Si tu l’utilises avec des élèves, informe l’établissement (et le délégué à la protection des données) et choisis une région européenne.
