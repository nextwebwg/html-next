$ErrorActionPreference = 'Stop'
$work = Join-Path ([System.IO.Path]::GetTempPath()) ('html-next-range-' + [System.Guid]::NewGuid().ToString('N'))
New-Item -Path $work -ItemType Directory | Out-Null
try {
    $helper = Join-Path $work 'native.py'
    $package = Join-Path $work 'ms-icu-win-x64.nupkg'
    Invoke-WebRequest 'https://raw.githubusercontent.com/nextwebwg/html-next/5d24483f0ff082316b2ef34276d55c005255f915/.github/diagnostics/windows-formatter/native.py' -OutFile $helper
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $helper).Hash -ne 'c4b52442856f53611809da20bc873e4acaf2778c6c204a89ec8cc53e59a09e5f') {
        throw 'Public native helper hash differs from the reviewed probe'
    }
    Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.icu.icu4c.runtime.win-x64/72.1.0.3/microsoft.icu.icu4c.runtime.win-x64.72.1.0.3.nupkg' -OutFile $package
    Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' |
        Select-Object ProductName, DisplayVersion, CurrentBuildNumber, UBR |
        ConvertTo-Json -Compress
    python -B (Join-Path $PSScriptRoot 'range-backend-probe.py') $helper (Join-Path $PSScriptRoot 'range-fixtures.json') --package $package --scratch $work
    if ($LASTEXITCODE -ne 0) { throw "Interval capability probe failed with exit code $LASTEXITCODE" }
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force
}
