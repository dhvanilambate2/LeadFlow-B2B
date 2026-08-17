$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

# Login first
$loginUrl = "https://outreach.justdigitalgurus.com/login"
$res = Invoke-WebRequest -Uri $loginUrl -WebSession $session -UserAgent $userAgent
if ($res.Content -match 'name="_token"\s+value="([^"]+)"') { $token = $matches[1] }
$body = @{ "_token" = $token; "email" = "teamseo.jdg@gmail.com"; "password" = "teamseo.jdg@gmail.com"; "remember" = "on" }
$postRes = Invoke-WebRequest -Uri $loginUrl -Method POST -Body $body -WebSession $session -UserAgent $userAgent

$outDir = "portal_data"
$files = Get-ChildItem -Path $outDir -Filter "*.html"

$allLinks = [System.Collections.Generic.HashSet[string]]::new()

foreach ($f in $files) {
    $content = Get-Content $f.FullName -Raw
    $matches = [regex]::Matches($content, 'href=["''](https?://outreach\.justdigitalgurus\.com/[^"'']*)["'']')
    foreach ($m in $matches) {
        $u = $m.Groups[1].Value -replace "#.*$", ""
        if ($u -notmatch "logout" -and $u -notmatch "export" -and $u -notmatch "\.svg" -and $u -notmatch "\.css" -and $u -notmatch "\.js") {
            $allLinks.Add($u) | Out-Null
        }
    }
}

Write-Host "Total Unique Links Found: $($allLinks.Count)"

foreach ($u in $allLinks) {
    $slug = ($u -replace "https://outreach\.justdigitalgurus\.com/?", "" -replace "/", "_")
    if (-not $slug) { $slug = "home" }
    $filePath = Join-Path $outDir "$slug.html"
    
    if (-not (Test-Path $filePath)) {
        Write-Host "Fetching new link: $u"
        try {
            $res = Invoke-WebRequest -Uri $u -WebSession $session -UserAgent $userAgent -TimeoutSec 15
            $res.Content | Out-File -FilePath $filePath -Encoding utf8
        } catch {
            Write-Host "Failed to fetch $u : $_"
        }
    }
}

# Also test guessing common routes like /recipient-lists/create, /email-accounts/create, /invitations/create, /users/create, etc.
$guessRoutes = @(
    "https://outreach.justdigitalgurus.com/recipient-lists/create",
    "https://outreach.justdigitalgurus.com/email-accounts/create",
    "https://outreach.justdigitalgurus.com/invitations/create",
    "https://outreach.justdigitalgurus.com/users/create",
    "https://outreach.justdigitalgurus.com/profile"
)

foreach ($u in $guessRoutes) {
    $slug = ($u -replace "https://outreach\.justdigitalgurus\.com/?", "" -replace "/", "_")
    $filePath = Join-Path $outDir "$slug.html"
    if (-not (Test-Path $filePath)) {
        Write-Host "Testing route: $u"
        try {
            $res = Invoke-WebRequest -Uri $u -WebSession $session -UserAgent $userAgent -TimeoutSec 15
            if ($res.StatusCode -eq 200) {
                Write-Host "Success 200 for $u"
                $res.Content | Out-File -FilePath $filePath -Encoding utf8
            }
        } catch {
            Write-Host "Failed or 404 for $u"
        }
    }
}
