$outDir = "portal_data"
$files = Get-ChildItem -Path $outDir -Filter "*.html"

$summaryData = @{
    TotalPages = $files.Count
    DashboardMetrics = @{}
    Campaigns = @()
    RecipientLists = @()
    Templates = @()
    Signatures = @()
    EmailAccounts = @()
    Users = @()
    InboxThreads = @()
    Documentation = @()
}

# 1. Parse Dashboard
$dashFile = Join-Path $outDir "dashboard.html"
if (Test-Path $dashFile) {
    $html = Get-Content $dashFile -Raw
    # Extract numbers/cards
    $cards = [regex]::Matches($html, '(?s)<div[^>]*class="[^"]*bg-white[^"]*"[^>]*>(.*?)</div>')
    $summaryData.DashboardHTML = $html
}

# 2. Parse Campaigns
$campFile = Join-Path $outDir "campaigns.html"
if (Test-Path $campFile) {
    $html = Get-Content $campFile -Raw
    # Extract table rows
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $cellText = ($r.Groups[1].Value -replace '<[^>]+>', '|' -replace '\|+', '|').Trim('|')
        if ($cellText -and $cellText -notmatch "Name|Status|Created") {
            $summaryData.Campaigns += $cellText
        }
    }
}

# 3. Parse Email Accounts
$emailFile = Join-Path $outDir "email-accounts.html"
if (Test-Path $emailFile) {
    $html = Get-Content $emailFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $cellText = ($r.Groups[1].Value -replace '<[^>]+>', '|' -replace '\|+', '|').Trim('|')
        if ($cellText -and $cellText -notmatch "Email|Sender|Daily Limit") {
            $summaryData.EmailAccounts += $cellText
        }
    }
}

# 4. Parse Templates
$tplFile = Join-Path $outDir "templates.html"
if (Test-Path $tplFile) {
    $html = Get-Content $tplFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $cellText = ($r.Groups[1].Value -replace '<[^>]+>', '|' -replace '\|+', '|').Trim('|')
        if ($cellText -and $cellText -notmatch "Name|Subject") {
            $summaryData.Templates += $cellText
        }
    }
}

# 5. Parse Users
$userFile = Join-Path $outDir "users.html"
if (Test-Path $userFile) {
    $html = Get-Content $userFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $cellText = ($r.Groups[1].Value -replace '<[^>]+>', '|' -replace '\|+', '|').Trim('|')
        if ($cellText -and $cellText -notmatch "Name|Email|Role") {
            $summaryData.Users += $cellText
        }
    }
}

# Output findings to JSON and console
$summaryData | ConvertTo-Json -Depth 5 | Out-File -FilePath "extracted_summary.json" -Encoding utf8
Write-Host "Extraction completed! Check extracted_summary.json"
