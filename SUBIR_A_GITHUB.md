# Cómo terminar la subida a GitHub

El repositorio local ya tiene el commit listo. El remoto tiene parte de los archivos
subidos por API, pero falta autenticación local para `git push` completo.

## Opción A (recomendada): git push con GitHub CLI

```bash
# Instala gh si no lo tienes, o usa el binario en /tmp/gh_2.67.0_macOS_arm64/bin
export PATH="/tmp/gh_2.67.0_macOS_arm64/bin:$PATH"

cd "/Users/manualvarezm/Grok Build/timer-app"
gh auth login
# Elige GitHub.com → HTTPS → Login with web browser

git push -u origin main
```

## Opción B: token personal

1. Crea un token en https://github.com/settings/tokens (scope `repo`)
2. Ejecuta:

```bash
cd "/Users/manualvarezm/Grok Build/timer-app"
export GITHUB_TOKEN=tu_token_aqui
node scripts/push-remaining.mjs
```

Repositorio: https://github.com/manuelalvarezmirand-pixel/pulse-timers
