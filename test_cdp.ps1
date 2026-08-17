Add-Type -AssemblyName System.Net.Http

# Start Edge with remote debugging port 9222
$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$profileDir = "c:\Users\HP\Desktop\antigravity\b2b_sales_outreach\edge_profile"
if (-not (Test-Path $profileDir)) { New-Item -ItemType Directory -Path $profileDir }

$process = Start-Process -FilePath $edgePath -ArgumentList "--headless=new --remote-debugging-port=9222 --user-data-dir=`"$profileDir`" --no-first-run --no-default-browser-check" -PassThru

Start-Sleep -Seconds 3

try {
    $client = New-Object System.Net.Http.HttpClient
    $json = $client.GetStringAsync("http://localhost:9222/json").Result
    Write-Host "CDP JSON Output:" $json
} catch {
    Write-Host "Failed to connect to CDP: $_"
} finally {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
}
