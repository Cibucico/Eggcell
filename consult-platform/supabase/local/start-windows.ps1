# Windows version of start.sh: a local, Docker-free stand-in for a Supabase
# project (Postgres + GoTrue sign-in + PostgREST data API + mail sink).
# For local testing only. Nothing here talks to the hosted project.
#
# Needs these on the machine (portable builds are fine):
#   PG_BIN        folder with psql.exe (a running PostgreSQL 15+ on 127.0.0.1:5432
#                 whose "postgres" superuser can connect without a password)
#   AUTH_EXE      the Supabase Auth (GoTrue) binary
#   POSTGREST_EXE the PostgREST binary
#   node on PATH
#
#   powershell -File supabase/local/start-windows.ps1          start, creating the database if needed
#   powershell -File supabase/local/start-windows.ps1 -Reset   wipe the database first
#   powershell -File supabase/local/start-windows.ps1 -Stop    stop the services this script started
param([switch]$Reset, [switch]$Stop)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..\..")

$PgBin = if ($env:PG_BIN) { $env:PG_BIN } else { "C:\Users\KAI\devtools\pgsql\bin" }
$AuthExe = if ($env:AUTH_EXE) { $env:AUTH_EXE } else { "C:\Users\KAI\devtools\auth\auth.exe" }
$RestExe = if ($env:POSTGREST_EXE) { $env:POSTGREST_EXE } else { "C:\Users\KAI\devtools\postgrest\postgrest.exe" }
$Db = if ($env:LOCAL_DB) { $env:LOCAL_DB } else { "consult_local" }
$Brand = if ($env:NEXT_PUBLIC_BRAND) { $env:NEXT_PUBLIC_BRAND } else { "inkqubo" }
$SiteUrl = if ($env:NEXT_PUBLIC_SITE_URL) { $env:NEXT_PUBLIC_SITE_URL } else { "http://localhost:3000" }
$AutoConfirm = if ($env:LOCAL_AUTOCONFIRM) { $env:LOCAL_AUTOCONFIRM } else { "true" }
$RunDir = ".local-supabase"
# PostgREST needs libpq.dll, which ships with PostgreSQL.
$env:PATH = "$PgBin;$env:PATH"
$PidFile = Join-Path $RunDir "pids.txt"
New-Item -ItemType Directory -Force $RunDir | Out-Null

function Stop-LocalStack {
  if (Test-Path $PidFile) {
    foreach ($id in Get-Content $PidFile) {
      try { Stop-Process -Id ([int]$id) -Force -ErrorAction Stop } catch {}
    }
    Remove-Item $PidFile -Force
  }
}
function Invoke-Psql([string[]]$Arguments) {
  & (Join-Path $PgBin "psql.exe") -U postgres -h 127.0.0.1 -q -v ON_ERROR_STOP=1 @Arguments
  if ($LASTEXITCODE -ne 0) { throw "psql failed: $Arguments" }
}
function Start-LocalService([string]$Name, [string]$Exe, [string[]]$Arguments, [hashtable]$Env) {
  foreach ($k in $Env.Keys) { Set-Item "env:$k" $Env[$k] }
  $extra = @{}
  if ($Arguments.Count -gt 0) { $extra.ArgumentList = $Arguments }
  $p = Start-Process -FilePath $Exe @extra -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $RunDir "$Name.log") -RedirectStandardError (Join-Path $RunDir "$Name.err.log")
  Add-Content $PidFile $p.Id
  return $p
}
function Wait-Http([string]$Url, [int]$Seconds = 30) {
  $end = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $end) {
    try { Invoke-WebRequest $Url -UseBasicParsing -TimeoutSec 2 | Out-Null; return $true } catch { Start-Sleep -Milliseconds 500 }
  }
  return $false
}
function New-RandomHex { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString("x2") }) }

Stop-LocalStack
if ($Stop) { "Stopped."; return }

if ($Reset) { Invoke-Psql @("-c", "drop database if exists $Db with (force)") }
$exists = & (Join-Path $PgBin "psql.exe") -U postgres -h 127.0.0.1 -tAc "select 1 from pg_database where datname = '$Db'"
$fresh = $false
if ($exists -ne "1") { "Creating database $Db"; Invoke-Psql @("-c", "create database $Db"); $fresh = $true }
Invoke-Psql @("-d", $Db, "-f", "supabase/local/setup.sql")

foreach ($f in "id-hash-secret", "jwt-secret") {
  if (-not (Test-Path "$RunDir/$f")) { Set-Content "$RunDir/$f" (New-RandomHex) -Encoding ascii -NoNewline }
}
$JwtSecret = (Get-Content "$RunDir/jwt-secret" -Raw).Trim()
$makeKey = "const c=require('crypto');const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const body=b({alg:'HS256',typ:'JWT'})+'.'+b({role:process.argv[1],iss:'supabase-local',iat:1700000000,exp:4102444800});console.log(body+'.'+c.createHmac('sha256',process.env.JWT).update(body).digest('base64url'))"
$env:JWT = $JwtSecret
$AnonKey = (node -e $makeKey anon).Trim()
$ServiceKey = (node -e $makeKey service_role).Trim()
Remove-Item env:JWT

$authEnv = @{
  GOTRUE_DB_DRIVER = "postgres"
  DATABASE_URL = "postgres://supabase_auth_admin:local-dev-only@127.0.0.1:5432/$Db`?sslmode=disable"
  DB_NAMESPACE = "auth"; GOTRUE_API_HOST = "127.0.0.1"; PORT = "9999"
  API_EXTERNAL_URL = "http://127.0.0.1:54321/auth/v1"
  GOTRUE_SITE_URL = $SiteUrl; GOTRUE_URI_ALLOW_LIST = "$SiteUrl/**"
  GOTRUE_JWT_SECRET = $JwtSecret; GOTRUE_JWT_EXP = "3600"
  GOTRUE_JWT_AUD = "authenticated"; GOTRUE_JWT_DEFAULT_GROUP_NAME = "authenticated"
  GOTRUE_JWT_ADMIN_ROLES = "service_role"
  GOTRUE_DISABLE_SIGNUP = "false"; GOTRUE_EXTERNAL_EMAIL_ENABLED = "true"
  GOTRUE_MAILER_AUTOCONFIRM = $AutoConfirm; GOTRUE_PASSWORD_MIN_LENGTH = "10"
  GOTRUE_SMTP_HOST = "127.0.0.1"; GOTRUE_SMTP_PORT = "2525"
  GOTRUE_SMTP_ADMIN_EMAIL = "no-reply@example.test"; GOTRUE_SMTP_MAX_FREQUENCY = "1s"
  GOTRUE_RATE_LIMIT_EMAIL_SENT = "1000"
  GOTRUE_MAILER_URLPATHS_CONFIRMATION = "/auth/v1/verify"; GOTRUE_MAILER_URLPATHS_RECOVERY = "/auth/v1/verify"
}

Start-LocalService "mail" "node" @("supabase/local/mail-sink.mjs") @{ MAIL_DIR = "$RunDir/mail" } | Out-Null

"Preparing the sign-in service's tables"
foreach ($k in $authEnv.Keys) { Set-Item "env:$k" $authEnv[$k] }
$m = Start-Process -FilePath $AuthExe -ArgumentList "migrate" -WindowStyle Hidden -PassThru `
  -RedirectStandardOutput (Join-Path $RunDir "auth-migrate.log") -RedirectStandardError (Join-Path $RunDir "auth-migrate.err.log")
$null = $m.Handle  # Windows PowerShell 5 only reports ExitCode if the handle was read
if (-not $m.WaitForExit(120000) -or $m.ExitCode -ne 0) { throw "Could not prepare the sign-in tables; see $RunDir/auth-migrate.err.log" }

"Starting the sign-in service"
Start-LocalService "auth" $AuthExe @("serve") $authEnv | Out-Null
if (-not (Wait-Http "http://127.0.0.1:9999/health")) { throw "Sign-in service failed to start; see $RunDir/auth.err.log" }

if ($fresh) {
  "Applying the schema and sample content"
  foreach ($f in Get-ChildItem supabase/migrations/*.sql | Sort-Object Name) { Invoke-Psql @("-d", $Db, "-f", $f.FullName) }
  $seed = "supabase/seed.$Brand.sql"
  if (-not (Test-Path $seed)) { $seed = "supabase/seed.sql" }
  Invoke-Psql @("-d", $Db, "-f", $seed)
}

"Starting the data API"
Start-LocalService "rest" $RestExe @() @{
  PGRST_DB_URI = "postgres://authenticator:local-dev-only@127.0.0.1:5432/$Db"
  PGRST_DB_SCHEMAS = "public"; PGRST_DB_ANON_ROLE = "anon"
  PGRST_DB_EXTRA_SEARCH_PATH = "public,extensions"; PGRST_JWT_SECRET = $JwtSecret
  PGRST_SERVER_HOST = "127.0.0.1"; PGRST_SERVER_PORT = "3001"
} | Out-Null
Start-LocalService "gateway" "node" @("supabase/local/gateway.mjs") @{} | Out-Null
if (-not (Wait-Http "http://127.0.0.1:3001/")) { throw "Data API failed to start; see $RunDir/rest.err.log" }

@"
# Written by supabase/local/start-windows.ps1. Local test stack only.
NEXT_PUBLIC_BRAND=$Brand
NEXT_PUBLIC_SITE_URL=$SiteUrl
ID_HASH_SECRET=$((Get-Content "$RunDir/id-hash-secret" -Raw).Trim())
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$AnonKey
SUPABASE_SECRET_KEY=$ServiceKey
"@ | Set-Content .env.local -Encoding ascii

""
"Local Supabase is running at http://127.0.0.1:54321 (database: $Db, brand: $Brand)."
"Settings were written to .env.local. Stop it with: -Stop"
