# Step 04 Roman Urdu Summary: Authorization with Better Auth aur D1

## Pehle krna kya chahiye (What needs to be done before starting):

1. **Step 3 ka code copy karein** - Step 3 ka code copy karein step-04-auth/ mein aur "Copying a step" rules follow karein. Worker `learn-mcp-step-04` ke naam se deploy hoga.

2. **D1 database banaen** - `cf d1 create` command se D1 auth database banaen, usko cloudflare.config.ts mein binding add karein. Pehle `--local` lagakar migrations apply karein (remote pe likhna galti hai). Better Auth ka schema abhi generate nahi karein, pehle plugins choose karein.

3. **Better Auth configure karein** - Ye major kaam hai:
   - Better Auth Worker mein set karein D1 database ke sath
   - **MCP plugin** shamil karein: `mcp()` from `@better-auth/mcp` (yehi OAuth server hai, alag `oauthProvider()` na add karein)
   - **CIMD plugin** shamil karein: `cimd()` from `@better-auth/cimd` (Client ID Metadata Documents - ye clients ko register karta hai)
   - **JWT plugin** use karein: `jwt()` from `better-auth/plugins`
   - **Organization plugin** lagayen: har user company (tenant) ke sath role (`member` ya `admin`) ka member banaen
   - Pehle sign-in par apni company banaen (personal company)

4. **Schema migrations generate karein** - `npx auth generate` se D1 ke liye migrations generate karein aur unhe apply karein.

5. **Zod masla** - Agar Worker shuru hone par `ZodLazy is not a constructor` bataye, to `vite.config.ts` mein `zod/v4` ko `zod` ke alias dene hain.

6. **/mcp endpoint protect karein** - Sirf verified token wale ko access dena. Agar token missing ho, to correct 401 response dena jisme `WWW-Authenticate` header ho jo clients ko sign-in point bataye.

7. **Notes per-user karein** - Workers KV keys ko prefix karein: `org:<orgId>:user:<userId>:note:<noteId>`. Sirf us user ke notes dikhein jinhone sign-in kiya hai. Admin ke liye `list_company_members` tool banaen jo members ko 403 error de.

8. **Har client se sign-in test karein** - Claude.ai, Claude Desktop, aur ChatGPT se connect karein aur sign-in karein. ChatGPT pe local dev mein bot-check page aa sakti hai, lekin deployed Worker pe kaam karegi.

9. **Security review karein** - Token validation, redirect URIs, secret handling aur CORS check karein. Agar aapne khud Client ID Metadata Documents fetch karein, to redirects (301, 302, 303, 307, 308) ko mana karein lekin 304 Not Modified se guzarinein.

10. **Screenshots commit karein** - `claude.png` aur `chatgpt.png` commit karein jo signing in aur apne notes ka use dikhayein.

11. **NOTES.md banaen** - Shuru se le kar akhir tak ka record rakhain, pehle line live `/mcp` URL ki, aur akhir ko "Reflection" section se complete karein jo ye likhe:
    - Kya sikhne ko mile
    - Kaam kaise mushkil tha aur maine usay kaise solved kiya
    - Agay main kya seekunga

12. **Tag lagayen aur commit karein** - `step-04-done` tag banaen aur push karein.

## Quick Command Reference (PowerShell style):

```powershell
# D1 database banayen
cf d1 create learn-mcp-step-04-auth

# Better Auth secret set karein (learner ko khud run karna)
cf workers secrets update BETTER_AUTH_SECRET

# D1 migrations apply (local first)
cf d1 migrations apply learn-mcp-step-04-auth --local

# Deploy karein
cf deploy
```

## Key Point:
Har user company (tenant) ke sath role member ya admin ka member banta hai, aur har notes key company aur user ID ke sath prefix hoati hai. Is se alag company ke log ek dosray ke notes nahi dekh sakte.

---
*Ye summary Step 04 ke README par based hai. Agay badhne se pehle ye confirm karein ke kuch change chahiye ya seedhey proceed karein.*