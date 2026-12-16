$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js 20+ is required. Install Node.js, then run this script again."
}
$nodeMajor = [int]((node -p "process.versions.node.split('.')[0]") -as [string])
if ($nodeMajor -lt 20) { throw "Node.js 20+ is required; detected major version $nodeMajor." }

function New-RandomSecret([int]$Bytes = 32) {
  $buffer = New-Object byte[] $Bytes
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
  return [Convert]::ToBase64String($buffer).TrimEnd("=").Replace("+", "-").Replace("/", "_")
}

$rootEnv = Join-Path $projectRoot ".env"
$backendEnv = Join-Path $projectRoot "backend/.env"
if (-not (Test-Path $rootEnv)) {
  "VITE_API_BASE_URL=http://localhost:4000/api" | Set-Content -Path $rootEnv -Encoding utf8
}
if (-not (Test-Path $backendEnv)) {
  $jwtSecret = New-RandomSecret
  $template = Get-Content (Join-Path $projectRoot "backend/.env.example") -Raw
  $template = $template.Replace("replace-with-at-least-32-random-characters", $jwtSecret)
  $template = $template.Replace("DEV_AUTO_MIGRATE=false", "DEV_AUTO_MIGRATE=true")
  Set-Content -Path $backendEnv -Value $template -Encoding utf8
}

Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
npm.cmd install
if ($LASTEXITCODE -ne 0) { throw "Frontend dependency installation failed." }
npm.cmd --prefix backend install
if ($LASTEXITCODE -ne 0) { throw "Backend dependency installation failed." }

Write-Host "Starting local PostgreSQL/pgvector and MAPSTEPS AI. AI calls remain disabled until a provider is configured in backend/.env." -ForegroundColor Green
npm.cmd run dev:all
