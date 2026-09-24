<#
.SYNOPSIS
  KanoonSetu W01-04 development-environment verification (Windows + WSL2 + Docker Desktop + pgvector).

.DESCRIPTION
  Run on each team laptop and paste the RESULT block into docs/ENVIRONMENT_VERIFICATION.md (via a PR).
  The script only reads system information and starts two throw-away containers (hello-world and
  pgvector/pgvector:pg17), which it removes afterwards. Pulling the images is a development-time download
  (exception X3); nothing here is part of the runtime.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File deploy\scripts\verify-dev-env.ps1 -Member "Swastik Singh"
#>
param([Parameter(Mandatory = $true)][string]$Member)

$ErrorActionPreference = 'Continue'
$results = [ordered]@{}
function Check($name, [scriptblock]$body) {
  try { $v = & $body; $results[$name] = if ($v) { "PASS - $v" } else { 'FAIL - no output' } }
  catch { $results[$name] = "FAIL - $($_.Exception.Message)" }
}

$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
Check 'Windows'   { "$($os.Caption) $($os.Version)" }
Check 'Hardware'  { '{0} logical CPUs, {1:N1} GB RAM' -f $cs.NumberOfLogicalProcessors, ($cs.TotalPhysicalMemory / 1GB) }
Check 'WSL2'      {
  $s = (wsl --status 2>&1 | Out-String) -replace "`0", ''
  if ($s -match 'Default Version:\s*2') { 'default version 2' } else { throw "WSL default version is not 2: $($s.Trim())" } }
Check 'Docker CLI'    { (docker version --format '{{.Client.Version}}' 2>$null) }
Check 'Docker daemon' {
  $v = docker version --format '{{.Server.Version}}' 2>$null
  if (-not $v) { throw 'daemon not reachable - start Docker Desktop and re-run' }
  "server $v; " + (docker info --format '{{.OperatingSystem}}, kernel {{.KernelVersion}}' 2>$null) }
Check 'Run container' {
  $o = docker run --rm hello-world 2>&1 | Out-String
  if ($o -match 'Hello from Docker') { 'hello-world ran' } else { throw ($o.Trim() -split "`n")[0] } }
Check 'pgvector' {
  $name = 'ks-verify-pgv'
  docker rm -f $name 2>$null | Out-Null
  docker run -d --name $name -e POSTGRES_PASSWORD=verify-only pgvector/pgvector:pg17 2>&1 | Out-Null
  $ready = $false
  for ($i = 0; $i -lt 60; $i++) { docker exec $name pg_isready -U postgres 2>$null | Out-Null; if ($LASTEXITCODE -eq 0) { $ready = $true; break }; Start-Sleep 1 }
  if (-not $ready) { docker rm -f $name | Out-Null; throw 'PostgreSQL did not become ready in 60 s' }
  $pg  = (docker exec $name psql -U postgres -tAc "select current_setting('server_version')" 2>&1 | Out-String).Trim()
  $ext = (docker exec $name psql -U postgres -tAc "create extension if not exists vector; select extversion from pg_extension where extname='vector'" 2>&1 | Out-String).Trim()
  $d   = (docker exec $name psql -U postgres -tAc "select '[1,2,3]'::vector <-> '[1,2,4]'::vector" 2>&1 | Out-String).Trim()
  docker rm -f $name | Out-Null
  if ($d -ne '1') { throw "vector distance query returned '$d'" }
  "PostgreSQL $pg, pgvector $($ext -split "`n" | Select-Object -Last 1), distance query OK" }

$overall = if ($results.Values | Where-Object { $_ -like 'FAIL*' }) { 'BLOCKED' } else { 'VERIFIED' }
"`n===== KANOONSETU W01-04 RESULT ====="
"Member:  $Member"
"Date:    $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
$results.GetEnumerator() | ForEach-Object { '{0,-14} {1}' -f $_.Key, $_.Value }
"Overall: $overall"
"===================================="
