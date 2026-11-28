# Database setup

This project uses PostgreSQL. The initial schema is in [`schema.sql`](./schema.sql) and creates four empty tables: `users`, `player_scores`, `user_picks`, and `user_scoring`.

## Create a Neon database

1. Create a PostgreSQL project in your Neon account and select the region you want.
2. In Neon, open the SQL Editor for the database.
3. Run the contents of `database/schema.sql`.
4. Confirm the four tables appear in the database. The script creates no user, player, pick, or scoring rows.

The schema is also compatible with standard PostgreSQL. You can apply it with `psql` against another PostgreSQL host:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/schema.sql
```

Set `DATABASE_URL` in the environment of the server that will connect to PostgreSQL. Do not commit the real connection string to the repository or expose it in browser-side code. For Neon, use the pooled connection string for a long-running web app and keep its password private.

## Tables

- `users`: unique username and PIN code.
- `player_scores`: one weekly stat record per player name, containing points, rebounds, and assists.
- `user_picks`: one row for each of the user's seven weekly player slots. Constraints prevent duplicate slots and duplicate players within a user's week, and ensure the referenced player score is from that week.
- `user_scoring`: one weekly total per user.

The schema stores PINs as **plain text**, as requested. This is not safe for a production login system: anyone who can read the users table can see every PIN. Restrict database access to the server, never return `pin_code` in API responses, and do not log PIN values. Replace this with a password hash before using real or reused credentials.

This change creates the schema only. The Neon project itself must be created in your account, and the application still needs server-side database connection code and API/auth integration before it reads or writes these tables.
