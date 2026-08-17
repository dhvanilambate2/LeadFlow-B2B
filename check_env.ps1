$paths = @(
    "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "C:\Program Files\Google\Chrome\Application\chrome.exe",
    "C:\Users\HP\AppData\Local\Google\Chrome\Application\chrome.exe"
)
foreach ($p in $paths) {
    Write-Host "$p : $(Test-Path $p)"
}

$dotnet = Get-Command dotnet -ErrorAction SilentlyContinue
Write-Host "dotnet: $($dotnet.Path)"
