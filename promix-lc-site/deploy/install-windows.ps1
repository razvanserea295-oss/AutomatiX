# install-windows.ps1
#
# Puts the Promix LC website on https://laser.automatix.online, on the Windows
# server that already runs automatix.online through the Cloudflare tunnel.
# Run it on that server via Instaleaza-Site-Laser.cmd (project root). Safe to re-run.
#
#   1. checks node / cloudflared / the tunnel config
#   2. runs the site's tests
#   3. adds an ingress rule  laser.automatix.online -> http://localhost:3900
#      to C:\cloudflared\config.yml (backup first, validated, restored on error)
#   4. creates the DNS record  (cloudflared tunnel route dns <tunnel> <host>)
#   5. starts the site (deploy\start-site.ps1)
#   6. restarts ONLY cloudflared (the ERP on :3500 keeps running; the public
#      URLs blink for a few seconds while the tunnel reconnects)
#   7. checks https://laser.automatix.online/api/health
#
# After this, Start-Automatix.cmd starts the site together with everything else.

param(
  [string]$Hostname       = 'laser.automatix.online',
  [int]$Port              = 3900,
  [string]$CloudflaredExe = 'C:\cloudflared\cloudflared.exe',
  [string]$CloudflaredCfg = 'C:\cloudflared\config.yml'
)

$ErrorActionPreference = 'Stop'
$SiteRoot    = Split-Path -Parent $PSScriptRoot
$ProjectRoot = Split-Path -Parent $SiteRoot
$LogDir      = Join-Path $ProjectRoot 'logs'
$PidFile     = Join-Path $LogDir 'automatix.pids.json'
New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

function Step([string]$m) { Write-Host ''; Write-Host $m -ForegroundColor Yellow }
function Ok([string]$m)   { Write-Host "       OK - $m" -ForegroundColor Green }
function Warn([string]$m) { Write-Host "       [!] $m" -ForegroundColor Yellow }
function Fail([string]$m) { Write-Host ''; Write-Host "EROARE: $m" -ForegroundColor Red; exit 1 }

# Native commands write progress to stderr; with ErrorActionPreference=Stop,
# PowerShell 5.1 would turn that into a terminating error. Capture it instead.
function Run-Native {
  param([string]$Exe, [string[]]$ArgList, [string]$Cwd = $null)
  $old = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  if ($Cwd) { Push-Location $Cwd }
  try {
    $out = & $Exe @ArgList 2>&1 | ForEach-Object { "$_" }
    $code = $LASTEXITCODE
  } finally {
    if ($Cwd) { Pop-Location }
    $ErrorActionPreference = $old
  }
  [PSCustomObject]@{ Code = $code; Out = ($out -join "`n") }
}

Clear-Host
Write-Host ''
Write-Host '==============================================' -ForegroundColor Cyan
Write-Host "   PROMIX LC  ->  https://$Hostname" -ForegroundColor Cyan
Write-Host '==============================================' -ForegroundColor Cyan

# ---------------------------------------------------------------------------
Step '[1/7] Verific dependintele...'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'node nu este instalat / nu este in PATH.' }
$nodeVer = (Run-Native 'node' @('-v')).Out.Trim()
if ([int]($nodeVer.TrimStart('v').Split('.')[0]) -lt 20) { Fail "Node $nodeVer - este necesar Node 20 sau mai nou." }
Ok "node $nodeVer"
if (-not (Test-Path (Join-Path $SiteRoot 'server.mjs'))) { Fail "Nu gasesc $SiteRoot\server.mjs" }
if (-not (Test-Path $CloudflaredExe)) { Fail "Nu gasesc $CloudflaredExe" }
if (-not (Test-Path $CloudflaredCfg)) { Fail "Nu gasesc $CloudflaredCfg" }
$cfgText = [System.IO.File]::ReadAllText($CloudflaredCfg)
$tm = [regex]::Match($cfgText, '(?m)^\s*tunnel:\s*["'']?([^\s"'']+)')
if (-not $tm.Success) { Fail "Nu gasesc linia 'tunnel:' in $CloudflaredCfg" }
$TunnelId = $tm.Groups[1].Value
Ok "tunel $TunnelId"

# ---------------------------------------------------------------------------
Step '[2/7] Rulez testele site-ului...'
$t = Run-Native 'node' @('--test', 'test/**/*.test.mjs') $SiteRoot
$summary = ($t.Out -split "`n" | Where-Object { $_ -match '^# (tests|pass|fail) ' }) -join ', '
if ($t.Code -ne 0) {
  Write-Host $t.Out
  Warn "Teste esuate ($summary)."
  $ans = Read-Host '       Continui oricum? (d/N)'
  if ($ans -notmatch '^[dDyY]') { Fail 'Instalare oprita.' }
} else { Ok $summary }

# ---------------------------------------------------------------------------
Step "[3/7] Adaug $Hostname in configuratia tunelului..."
$hostRe = '(?m)^\s*-\s*hostname:\s*["'']?' + [regex]::Escape($Hostname) + '["'']?\s*$'
$backup = $null
if ([regex]::IsMatch($cfgText, $hostRe)) {
  Ok 'regula exista deja - nu modific nimic'
} else {
  # The catch-all is the first rule with no hostname: "- service: ...". Insert the
  # new rule above it (and above the comment lines that belong to it).
  $cm = [regex]::Match($cfgText, '(?m)^(?:[ \t]*#[^\r\n]*\r?\n)*([ \t]*)-[ \t]*service:')
  if (-not $cm.Success) { Fail "Nu gasesc regula finala '- service: ...' (catch-all) in $CloudflaredCfg" }
  $nl = if ($cfgText.Contains("`r`n")) { "`r`n" } else { "`n" }
  $ind = $cm.Groups[1].Value
  $rule = @(
    "$ind# Promix LC - site taiere laser (promix-lc-site, node 127.0.0.1:$Port)",
    "$ind- hostname: $Hostname",
    "$ind  service: http://localhost:$Port",
    "$ind  originRequest:",
    "$ind    connectTimeout: 30s",
    "$ind    httpHostHeader: $Hostname",
    ''
  ) -join $nl
  $newText = $cfgText.Insert($cm.Index, $rule)
  $backup = "$CloudflaredCfg.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss')
  Copy-Item $CloudflaredCfg $backup -Force
  [System.IO.File]::WriteAllText($CloudflaredCfg, $newText, (New-Object System.Text.UTF8Encoding($false)))
  Ok "regula adaugata (backup: $backup)"
}
$v = Run-Native $CloudflaredExe @('tunnel', '--config', $CloudflaredCfg, 'ingress', 'validate')
if ($v.Code -ne 0) {
  Write-Host $v.Out
  if ($backup) { Copy-Item $backup $CloudflaredCfg -Force; Warn 'configuratia veche a fost restaurata' }
  Fail 'cloudflared ingress validate a esuat.'
}
$rr = Run-Native $CloudflaredExe @('tunnel', '--config', $CloudflaredCfg, 'ingress', 'rule', "https://$Hostname")
if ($rr.Out -notmatch [regex]::Escape(":$Port")) {
  Write-Host $rr.Out
  if ($backup) { Copy-Item $backup $CloudflaredCfg -Force; Warn 'configuratia veche a fost restaurata' }
  Fail "https://$Hostname nu ajunge la portul $Port."
}
Ok 'configuratie valida'

# ---------------------------------------------------------------------------
Step "[4/7] Creez inregistrarea DNS pentru $Hostname..."
$d = Run-Native $CloudflaredExe @('tunnel', 'route', 'dns', $TunnelId, $Hostname)
if ($d.Code -eq 0) {
  Ok ($d.Out -split "`n" | Select-Object -Last 1)
} elseif ($d.Out -match 'already exists') {
  Warn 'Exista deja o inregistrare DNS cu acest nume. Daca site-ul nu raspunde la pasul 7,'
  Warn "verifica in Cloudflare (DNS) ca '$($Hostname.Split('.')[0])' este CNAME -> $TunnelId.cfargotunnel.com (Proxied)."
} else {
  Write-Host $d.Out
  Warn 'Nu am putut crea DNS-ul automat (lipseste cert.pem? ruleaza: cloudflared tunnel login).'
  Warn "Sau adauga manual in Cloudflare > DNS:  CNAME  $($Hostname.Split('.')[0])  ->  $TunnelId.cfargotunnel.com  (Proxied)"
}

# ---------------------------------------------------------------------------
Step "[5/7] Pornesc site-ul pe :$Port..."
try { $laserPid = & (Join-Path $PSScriptRoot 'start-site.ps1') -Port $Port }
catch { Fail $_.Exception.Message }

# ---------------------------------------------------------------------------
Step '[6/7] Repornesc tunelul cloudflared (cateva secunde)...'
foreach ($p in Get-Process -Name 'cloudflared' -ErrorAction SilentlyContinue) {
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Seconds 2
$CloudfLog = Join-Path $LogDir 'cloudflared.log'
$tun = Start-Process -FilePath $CloudflaredExe `
                     -ArgumentList @('tunnel', '--config', $CloudflaredCfg, 'run') `
                     -WindowStyle Hidden `
                     -RedirectStandardOutput $CloudfLog `
                     -RedirectStandardError "$CloudfLog.err" `
                     -PassThru
Ok "cloudflared PID $($tun.Id)"

# Record PIDs so Stop-Automatix.cmd stops them too.
$pids = [ordered]@{}
if (Test-Path $PidFile) {
  try { (Get-Content $PidFile -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $pids[$_.Name] = $_.Value } } catch {}
}
$pids['laser'] = $laserPid
$pids['cloudflared'] = $tun.Id
[PSCustomObject]$pids | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

# ---------------------------------------------------------------------------
Step "[7/7] Verific https://$Hostname ..."
$public = $false
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Seconds 3
  try {
    $r = Invoke-WebRequest -Uri "https://$Hostname/api/health" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    if ($r.StatusCode -eq 200) { $public = $true; break }
  } catch {}
}
if ($public) { Ok "https://$Hostname raspunde" }
else {
  Warn 'Inca nu raspunde din acest PC (DNS nou - poate dura cateva minute).'
  Warn "Incearca de pe telefon: https://$Hostname   Log tunel: $CloudfLog.err"
}
try {
  $r = Invoke-WebRequest -Uri 'https://automatix.online/api/health' -UseBasicParsing -TimeoutSec 8 -ErrorAction Stop
  if ($r.StatusCode -eq 200) { Ok 'https://automatix.online raspunde in continuare' }
} catch { Warn 'https://automatix.online nu a raspuns inca - tunelul se reconecteaza, reverifica in 30s.' }

Write-Host ''
Write-Host '==============================================' -ForegroundColor Cyan
Write-Host "  Site:     https://$Hostname" -ForegroundColor White
Write-Host "  Comenzi:  $SiteRoot\data\orders" -ForegroundColor White
Write-Host "  Log:      $LogDir\laser-site.log" -ForegroundColor White
Write-Host '  Pornire:  Start-Automatix.cmd porneste si site-ul laser' -ForegroundColor White
Write-Host '  E-mail:   pune SMTP_* in promix-lc-site\.env (vezi .env.example),' -ForegroundColor White
Write-Host '            altfel comenzile se salveaza doar in folderul de mai sus.' -ForegroundColor White
Write-Host '==============================================' -ForegroundColor Cyan
