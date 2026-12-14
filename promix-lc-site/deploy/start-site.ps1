# start-site.ps1
#
# (Re)starts the Promix LC website (promix-lc-site) as a DETACHED, hidden node
# process on 127.0.0.1:<Port>, waits for /api/health and returns the PID.
# Used by scripts\automatix-launcher.ps1 and by install-windows.ps1.
#
# The site only listens on localhost: the public URL (https://laser.automatix.online)
# reaches it through the Cloudflare tunnel. Secrets (SMTP) go in promix-lc-site\.env.

param(
  [int]$Port = 3900
)

$ErrorActionPreference = 'Stop'
$SiteRoot    = Split-Path -Parent $PSScriptRoot
$ProjectRoot = Split-Path -Parent $SiteRoot
$LogDir      = Join-Path $ProjectRoot 'logs'
$ArchiveDir  = Join-Path $LogDir 'archive'
New-Item -ItemType Directory -Path $ArchiveDir -Force | Out-Null
$Log = Join-Path $LogDir 'laser-site.log'

if (-not (Test-Path (Join-Path $SiteRoot 'server.mjs'))) { throw "Lipseste $SiteRoot\server.mjs" }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'node nu este in PATH' }

# Stop a previous instance listening on the port.
$conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
foreach ($c in $conns) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue }
if ($conns) { Start-Sleep -Seconds 1 }

# Keep the previous run's log (crash forensics), newest 10 per stream.
foreach ($f in @($Log, "$Log.err")) {
  if ((Test-Path $f) -and ((Get-Item $f).Length -gt 0)) {
    $base = [System.IO.Path]::GetFileName($f)
    Move-Item $f (Join-Path $ArchiveDir ("$base." + (Get-Date -Format 'yyyyMMdd-HHmmss'))) -Force
    Get-ChildItem $ArchiveDir -Filter "$base.*" | Sort-Object LastWriteTime -Descending |
      Select-Object -Skip 10 | ForEach-Object { Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue }
  }
}

# Environment for the child only: set, start, then restore the caller's values.
$vars = @{
  PORT        = "$Port"
  HOST        = '127.0.0.1'
  TRUST_PROXY = '1'                       # behind Cloudflare: rate limit uses CF-Connecting-IP
  DATA_DIR    = (Join-Path $SiteRoot 'data')
}
$saved = @{}
foreach ($k in $vars.Keys) { $saved[$k] = [Environment]::GetEnvironmentVariable($k, 'Process') }
try {
  foreach ($k in $vars.Keys) { [Environment]::SetEnvironmentVariable($k, $vars[$k], 'Process') }
  $proc = Start-Process -FilePath 'node' `
                        -ArgumentList @('--env-file-if-exists=.env', 'server.mjs') `
                        -WorkingDirectory $SiteRoot `
                        -WindowStyle Hidden `
                        -RedirectStandardOutput $Log `
                        -RedirectStandardError "$Log.err" `
                        -PassThru
} finally {
  foreach ($k in $saved.Keys) { [Environment]::SetEnvironmentVariable($k, $saved[$k], 'Process') }
}

$ready = $false
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Milliseconds 750
  if ($proc.HasExited) { break }
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
    if ($r.StatusCode -eq 200) { $ready = $true; break }
  } catch {}
}
if (-not $ready) {
  $why = if ($proc.HasExited) { 'procesul s-a oprit' } else { 'nu raspunde' }
  throw "Site-ul laser $why. Vezi $Log.err"
}
Write-Host "       OK - http://127.0.0.1:$Port (PID $($proc.Id))" -ForegroundColor Green
return $proc.Id
