# irm https://raw.githubusercontent.com/Tsurai7/claude-wrapped/main/install.ps1 | iex
# a script block, so iex doesn't leave these preferences in the user's session
& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue' # Windows PowerShell downloads many times slower with the progress bar

  $url = if ($env:CLAUDE_WRAPPED_URL) { $env:CLAUDE_WRAPPED_URL } else { 'https://github.com/Tsurai7/claude-wrapped/releases/latest/download' }
  # x64 only: Windows on ARM runs it under emulation
  $name = 'claude-wrapped-windows-x64.exe'
  $dir = Join-Path $env:LOCALAPPDATA 'claude-wrapped'
  $exe = Join-Path $dir 'claude-wrapped.exe'
  $tmp = Join-Path $dir "$name.download"
  $sums = Join-Path $dir 'SHA256SUMS'

  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Write-Host "Downloading $name..."
  Invoke-WebRequest -UseBasicParsing -Uri "$url/$name" -OutFile $tmp
  Invoke-WebRequest -UseBasicParsing -Uri "$url/SHA256SUMS" -OutFile $sums
  $expected = Get-Content $sums | ForEach-Object { $f = $_ -split '\s+'; if ($f[1] -eq $name) { $f[0] } }
  $actual = (Get-FileHash -Algorithm SHA256 -Path $tmp).Hash.ToLower()
  Remove-Item $sums
  if (-not $expected -or $expected -ne $actual) {
    Remove-Item $tmp
    throw "The download doesn't match its SHA-256 sum; nothing was installed."
  }
  Move-Item -Force -Path $tmp -Destination $exe
  Write-Host "Installed $exe $(& $exe --version)"

  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not (($userPath -split ';') -contains $dir)) {
    [Environment]::SetEnvironmentVariable('Path', (($userPath, $dir) -ne '' -join ';'), 'User')
    $env:Path += ";$dir"
    Write-Host "Added $dir to your PATH (new terminals pick it up)."
  }

  Write-Host ''
  Write-Host '  claude-wrapped          your Wrapped in the browser'
  Write-Host '  claude-wrapped phone    the same, plus a QR code for your phone on the same Wi-Fi'
}
