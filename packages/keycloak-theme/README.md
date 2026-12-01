# @mentorapredict/keycloak-theme

Login theme of the MentoraPredict Keycloak realm, made with [Keycloakify](https://www.keycloakify.dev) 11 (DOC-ARQ-13, section 4). The web application sends people to Keycloak to sign in (OIDC with PKCE). This theme makes that page look like the platform: logo, name of the institution, DOC-UXD-03 colours, Spanish in "usted".

It themes the **login** pages only (sign in, reset password, update password, OTP, errors, sign out). The account console keeps the Keycloak one (`accountThemeImplementation: 'none'`).

## How it is built

- Every page uses the default Keycloakify structure (`DefaultPage` and `Template`). The PatternFly style sheet of Keycloak is **not** loaded (`doUseDefaultCss={false}`).
- [src/theme.css](src/theme.css) is the whole visual identity. It is written against the class keys that Keycloakify always prints (`kcFormCardClass`, `kcInputClass`...) and the element ids. The tokens are the same as [web/src/styles/index.css](../../web/src/styles/index.css).
- [src/login/i18n.ts](src/login/i18n.ts) replaces the Keycloak Spanish messages with "usted". A wrong user, a wrong password, a disabled account and a locked account show **one** generic message, and the reset-password message never says whether the account exists.
- The name under the logo is the `displayName` of the realm. The logo is drawn in CSS, so it needs no file.
- System fonts, no font download.

## Commands

```bash
pnpm --filter @mentorapredict/keycloak-theme dev        # a page without Keycloak, mocked
pnpm --filter @mentorapredict/keycloak-theme test
pnpm --filter @mentorapredict/keycloak-theme package    # builds dist_keycloak/*.jar (needs Maven and Java)
```

With `dev`, choose the page with `?page=`: `http://localhost:5173/?page=login-reset-password.ftl`.

`package` is not part of `pnpm build` on purpose: Maven downloads a lot and takes minutes. Run it when the theme changes.

## Try it in the local Keycloak

The local Keycloak lives in `mentorapredict-services` (`compose.yml`, profile `keycloak`). From this folder, with the services `.env` already created:

```bash
pnpm package
export KEYCLOAK_THEME_JAR="$PWD/dist_keycloak/keycloak-theme-for-kc-all-other-versions.jar"
docker compose -f ../../../mentorapredict-services/compose.yml -f dev/compose.theme.yml \
  --project-directory ../../../mentorapredict-services --profile keycloak up -d keycloak keycloak-postgres
node scripts/apply-realm-theme.mjs --display-name "Unidad Educativa Ejemplo"
```

In PowerShell use `$env:KEYCLOAK_THEME_JAR = "..."`. The script sets `loginTheme`, Spanish as the only language and the display name, through the admin API of a Keycloak **on this machine** (it refuses any other address and never prints credentials). Use `--env <path>` if the services repository is not next to this one, and `--reset` to go back to the Keycloak theme.

Then open `http://localhost:5173` and press "Iniciar sesión".

## What is still needed in `mentorapredict-services`

This package only produces the JAR. The deployment is a change in the other repository:

1. Copy the JAR to `/opt/keycloak/providers/` in the Keycloak image (or mount it) for every environment.
2. In `infra/local/keycloak/mentora-realm.json` set `"loginTheme": "mentora"`, `"internationalizationEnabled": true`, `"supportedLocales": ["es"]` and `"defaultLocale": "es"`. `displayName` should be the institution.
3. The reset-password link and the "Mantener la sesión iniciada" option depend on `resetPasswordAllowed` and `rememberMe` of the realm. Today the local realm has the first one off, so the link is not shown.

The text of the reset page says the link is valid for 30 minutes. If the realm changes that lifespan, change the message `emailInstruction` too.
