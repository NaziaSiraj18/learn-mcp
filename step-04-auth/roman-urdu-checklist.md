# Roman Urdu Checklist: Step 04 Secrets aur Migration

## 1. BETTER_AUTH_SECRETgenerate kro
```powershell
# New secret generate karo
cf workers secrets generate BETTER_AUTH_SECRET

# Ya ye command use karo:
ncf workers secrets generate BETTER_AUTH_SECRET
```

## 2. Secret value save karo
- Output copy karo
- `.env` ya `.dev.vars` mein daal do
- Production mein `cf workers secrets update` use karo

## 3. D1 Database migrations apply karo
```powershell
# Local se apply karo pehle
cf d1 migrations apply <database-id> --local

# Phir remote database par
cf d1 migrations apply <database-id>
```

## 4. KV Namespace set up karo
```powershell
# Naya KV namespace banao ya existing use karo
cf workers kv namespace add <namespace-name> <binding-name>
```

## 5. OAuth Client Configuration
- Better Auth kay client credentials check karo
- Redirect URIs set karo (http://localhost:8787/... aur production URLs)
- CIMD (Client ID Metadata Documents) set karo

## 6. MCP Resource aur Endpoints
- `/auth` resource set karo (already auth.ts main file mein hai)
- `/login` aur `/consent` pages exist karni chahiye
- MCP endpoint `/mcp` kaam kar raha hai ya nahi?

## 7. Tools register hui hain check karo
- `list_notes`, `get_note`, `create_note`, `delete_note` tools work kar rahe hain
- `list_company_members` tool admin access check karo

## 8. Resource `note://{id}` kaam kar raha hai check karo
- Notes read aur delete karo
- orgId aur userId se scoping check karo

## 9. Local development test karo
```powershell
# Server shuru karo
npm run dev

# Phir MCP Inspector ya Claude se connect karo
```

## 10. Deploy karo
```powershell
# Production mein deploy karo
cf workers deploy

# Secrets ya environment variables check karo
cf workers secrets list
```

## 11. Cross-tenant isolation check karo
- Different orgs ke notes doosray ko dikh nahi rahe hon
- Each user ke data ka uski org se proper scoping hai

## 12. Screenshots lelo jo zruri hain
- Working MCP server ka screenshot (Chat mein tools dikh rahe hain)
- Authentication flow ka screenshot
- Notes create aur list karne ka screenshot
- Error messages clear dikh rahe hon

### Zaroori screenshots:
1. MCP server running in Claude with tools listed
2. Successful note creation
3. List notes working with proper org/user scoping
4. Admin tools (list_company_members) working with admin role

## 13. Common errors aur unka hal

### TS errors (already fixed):
- `loginPage` aur `consentPage` missing → auth.ts main file mein add kar diya gayi hai

### Runtime errors:
- "fetchClientMetadataResource not defined" → cimd options mein add kar diya gaya hai
- KV namespace not found → `.dev.vars` mein `NOTES` set karo
- D1 database not accessible → migrations apply karo

## 14. Final verification
```powershell
# TypeScript check
npm run typecheck  # ya: npx tsc --noEmit

# Agar ye clear ho to deploy karo
cf workers deploy
```