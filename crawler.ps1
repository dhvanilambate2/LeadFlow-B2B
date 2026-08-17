$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

# 1. Login
$loginUrl = "https://outreach.justdigitalgurus.com/login"
$res = Invoke-WebRequest -Uri $loginUrl -WebSession $session -UserAgent $userAgent
if ($res.Content -match 'name="_token"\s+value="([^"]+)"') {
    $token = $matches[1]
} else {
    Write-Error "No CSRF token found"
    exit 1
}

$body = @{
    "_token"   = $token
    "email"    = "teamseo.jdg@gmail.com"
    "password" = "teamseo.jdg@gmail.com"
    "remember" = "on"
}
$postRes = Invoke-WebRequest -Uri $loginUrl -Method POST -Body $body -WebSession $session -UserAgent $userAgent

# Directory for outputs
$outDir = "portal_data"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir }

# Initial queue of URLs to visit
$queue = [System.Collections.Generic.Queue[string]]::new()
$visited = [System.Collections.Generic.HashSet[string]]::new()

$initialUrls = @(
    "https://outreach.justdigitalgurus.com/dashboard",
    "https://outreach.justdigitalgurus.com/templates",
    "https://outreach.justdigitalgurus.com/signatures",
    "https://outreach.justdigitalgurus.com/campaigns",
    "https://outreach.justdigitalgurus.com/inbox",
    "https://outreach.justdigitalgurus.com/recipient-lists",
    "https://outreach.justdigitalgurus.com/email-accounts",
    "https://outreach.justdigitalgurus.com/users",
    "https://outreach.justdigitalgurus.com/how-to-use"
)

foreach ($u in $initialUrls) {
    $queue.Enqueue($u)
}

$report = @()

while ($queue.Count -gt 0) {
    $url = $queue.Dequeue()
    if ($visited.Contains($url)) { continue }
    $visited.Add($url) | Out-Null

    Write-Host "Visiting: $url"
    try {
        $res = Invoke-WebRequest -Uri $url -WebSession $session -UserAgent $userAgent -TimeoutSec 15
        
        # Save HTML page
        $slug = ($url -replace "https://outreach\.justdigitalgurus\.com/?", "" -replace "/", "_")
        if (-not $slug) { $slug = "home" }
        $filePath = Join-Path $outDir "$slug.html"
        $res.Content | Out-File -FilePath $filePath -Encoding utf8

        # Extract title
        $title = ""
        if ($res.Content -match "<title>(.*?)</title>") { $title = $matches[1].Trim() }

        # Extract headings / key text
        $h1s = ([regex]::Matches($res.Content, "(?i)<h[1-3][^>]*>(.*?)</h[1-3]>") | ForEach-Object { ($_.Groups[1].Value -replace "<[^>]+>", "").Trim() }) -join " | "

        $report += [PSCustomObject]@{
            URL = $url
            File = $filePath
            Title = $title
            Headings = $h1s
            SizeBytes = $res.Content.Length
        }

        # Extract new links
        $links = [regex]::Matches($res.Content, 'href=["''](https?://outreach\.justdigitalgurus\.com/[^"'']*)["'']')
        foreach ($l in $links) {
            $linkUrl = $l.Groups[1].Value -replace "#.*$", ""
            if (-not $visited.Contains($linkUrl) -and -not $queue.Contains($linkUrl)) {
                # Don't visit logout or method=POST endpoints
                if ($linkUrl -notmatch "logout" -and $linkUrl -notmatch "export" -and $linkUrl -notmatch "\.svg" -and $linkUrl -notmatch "\.css" -and $linkUrl -notmatch "\.js") {
                    $queue.Enqueue($linkUrl)
                }
            }
        }
    } catch {
        Write-Host "Failed to fetch $url : $_"
    }
}

$report | Format-Table -AutoSize | Out-String | Write-Host
$report | Export-Csv -Path "portal_summary.csv" -NoTypeInformation
