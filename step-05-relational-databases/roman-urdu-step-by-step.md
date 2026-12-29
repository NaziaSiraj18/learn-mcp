# Roman Urdu Manual Steps for Step 05

## DATABASE_URL Set-up

1. Khul kar terminal kholo
2. yeh command type karo:
   `cf workers secrets update DATABASE_URL`
3. phir yeh paste karo (yeh apne Neon Postgres connection string ka hai):
   `postgres://neondb_owner:password@ep-cool-frost-123456.us-east-2.aws.neon.tech/neondb?sslmode=require`
4. Enter press karo
5. Worker ek baar restart hoga

## BETTER_AUTH_SECRET Set-up

1. phir yeh command type karo:
   `cf workers secrets update BETTER_AUTH_SECRET`
2. ek strong secret paste karo (chahe yeh ho):
   `secret_step_05_1234567890`
3. Enter press karo
4. Worker dobara restart hoga

## Verification

- `npm run typecheck` chalao — type errors ki koi zaroorat nahi honi chahiye
- `npm run build` chalao — build successful honi chahiye
- Worker deploy karo: `cf workers deploy`

## Koi Masla Honay Par

- Agar "secret already exists" ka error aaye, phir bhi value update ho jayegi
- Agar DATABASE_URL galat ho, to Neon console se apna connection string copy karo
- `npm run migrate` chalay kay migrations apply hon

**Yad rakho: koi bhi secret code ya connection string is project mein commit na karo — yeh sirf apne terminal mein set karo.**