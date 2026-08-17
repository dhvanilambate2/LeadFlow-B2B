$html = Get-Content -Path "dashboard_direct.html" -Raw

Write-Host "=================== DASHBOARD OVERVIEW ==================="
if ($html -match "<title>(.*?)</title>") {
    Write-Host "Title: $($matches[1].Trim())"
}

Write-Host "`n--- LINKS & NAV ITEMS FOUND ---"
$linkMatches = [regex]::Matches($html, 'href=["''](https?://outreach\.justdigitalgurus\.com[^"'']*)["'']')
$uniqueLinks = @{}
foreach ($l in $linkMatches) {
    $url = $l.Groups[1].Value
    $uniqueLinks[$url] = $true
}
foreach ($url in $uniqueLinks.Keys) {
    Write-Host "Found Link: $url"
}

Write-Host "`n--- NAV TEXT / MENU ITEMS ---"
$navMatches = [regex]::Matches($html, '(?s)<a[^>]*>(.*?)</a>')
foreach ($m in $navMatches) {
    $cleanText = ($m.Groups[1].Value -replace '<[^>]+>', '').Trim() -replace '\s+', ' '
    if ($cleanText) {
        Write-Host "Nav Item: $cleanText"
    }
}
