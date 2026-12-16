# Writes the OpenAI API key into backend/.env without echoing it to the screen,
# to the console history, or to any chat transcript.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\set-ai-key.ps1
# Fastest path: copy the key first, then run this and press Enter.
param([switch]$FromClipboard)
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root "backend\.env"
if (-not (Test-Path $envFile)) { throw "Cannot find $envFile" }

function Mask([string]$value) {
  if ([string]::IsNullOrWhiteSpace($value)) { return "EMPTY" }
  if ($value.Length -le 12) { return "too short ($($value.Length) chars)" }
  return "$($value.Substring(0,5))...$($value.Substring($value.Length-4)) ($($value.Length) chars)"
}

function LooksLikeKey([string]$value) {
  return ($value -match '^[A-Za-z0-9_\-]{20,}$')
}

$clipboard = ""
try { $clipboard = ((Get-Clipboard -Raw -ErrorAction Stop) -replace "\s", "") } catch { $clipboard = "" }

$key = ""
if ($FromClipboard) {
  if (-not (LooksLikeKey $clipboard)) {
    throw "Clipboard does not contain an API key (found $(Mask $clipboard)). Copy the key with Ctrl+C, then run this script again."
  }
  $key = $clipboard
  Write-Host "Using clipboard value: $(Mask $key)" -ForegroundColor Cyan
} else {
Write-Host ""
Write-Host "OpenAI / OpenAI-compatible API key" -ForegroundColor Cyan
if (LooksLikeKey $clipboard) {
  Write-Host "Clipboard contains: $(Mask $clipboard)"
  Write-Host "Press Enter to use the clipboard value, or paste a different key instead."
} else {
  Write-Host "Clipboard does not contain a key yet. Copy the key (Ctrl+C) and run this script again,"
  Write-Host "or paste it below. Input is hidden."
}

for ($attempt = 1; $attempt -le 3; $attempt++) {
  $secure = Read-Host -AsSecureString "Key"
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { $typed = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  $typed = ($typed -replace "\s", "")
  if ([string]::IsNullOrWhiteSpace($typed)) { $key = $clipboard } else { $key = $typed }
  if (LooksLikeKey $key) { break }
  Write-Host "Got $(Mask $key). That does not look like an API key. Try again." -ForegroundColor Yellow
}
}

if (-not (LooksLikeKey $key)) {
  throw "No usable key after 3 attempts. Nothing was changed. Copy the key with Ctrl+C first, then run this script and press Enter."
}
if (-not $key.StartsWith("sk-")) {
  Write-Host "Warning: OpenAI keys start with 'sk-'. Saving anyway; the connection test will confirm." -ForegroundColor Yellow
}

$env:MAPSTEPS_NEW_KEY = $key
$node = @'
const fs = require("fs");
const path = process.argv[2];
const key = process.env.MAPSTEPS_NEW_KEY || "";
if (!key) { console.error("No key in environment."); process.exit(1); }
const text = fs.readFileSync(path, "utf8");
if (!/^AI_API_KEY=/m.test(text)) { console.error("AI_API_KEY line not found."); process.exit(1); }
const updated = text.replace(/^AI_API_KEY=.*$/m, "AI_API_KEY=" + key);
fs.writeFileSync(path, updated, "utf8");
console.log("Saved to backend/.env: " + key.slice(0, 5) + "..." + key.slice(-4) + " (" + key.length + " chars)");
'@
$tmp = Join-Path $env:TEMP "mapsteps-set-key.cjs"
Set-Content -Path $tmp -Value $node -Encoding UTF8
node $tmp $envFile
Remove-Item $tmp -ErrorAction SilentlyContinue
Remove-Item Env:\MAPSTEPS_NEW_KEY -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Done. Next: tell the assistant, or restart the API and press 'Test AI connection' in Settings." -ForegroundColor Green
