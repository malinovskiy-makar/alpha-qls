// Выкладка на свой хостинг по SSH (rsync встроен в macOS).
// Настройки лежат в файле .env.deploy в корне проекта (в git не попадает):
//   DEPLOY_SSH=логин@адрес-сервера
//   DEPLOY_PATH=путь/к/папке/сайта/public_html
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const file = '.env.deploy'
if (!existsSync(file)) {
  console.error(`\nНет файла ${file}. Создайте его по инструкции из чата и запустите снова.\n`)
  process.exit(1)
}
const env = Object.fromEntries(
  readFileSync(file, 'utf8').split('\n')
    .map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
)
const { DEPLOY_SSH, DEPLOY_PATH } = env
if (!DEPLOY_SSH || !DEPLOY_PATH) {
  console.error(`\nВ ${file} должны быть строки DEPLOY_SSH=... и DEPLOY_PATH=...\n`)
  process.exit(1)
}
const run = (c) => execSync(c, { stdio: 'inherit' })
run('node scripts/media.mjs')
run('npm run build')
run(`rsync -az --delete --exclude .well-known -e ssh dist/ "${DEPLOY_SSH}:${DEPLOY_PATH.replace(/\/?$/, '/')}"`)
console.log('\nГотово, сайт обновлён.\n')
