$outDir = "portal_data"

# 1. Analyze Dashboard Metrics
$dashFile = Join-Path $outDir "dashboard.html"
$dashHtml = Get-Content $dashFile -Raw

# 2. Analyze Campaigns
$campaignsList = @()
$campFile = Join-Path $outDir "campaigns.html"
if (Test-Path $campFile) {
    $html = Get-Content $campFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $text = ($r.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
        if ($text -and $text -notmatch "Name Status Created") {
            $campaignsList += $text
        }
    }
}

# 3. Analyze Recipient Lists
$recipientLists = @()
$recFile = Join-Path $outDir "recipient-lists.html"
if (Test-Path $recFile) {
    $html = Get-Content $recFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $text = ($r.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
        if ($text -and $text -notmatch "Name Contacts Created") {
            $recipientLists += $text
        }
    }
}

# 4. Analyze Email Accounts
$emailAccounts = @()
$accFile = Join-Path $outDir "email-accounts.html"
if (Test-Path $accFile) {
    $html = Get-Content $accFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $text = ($r.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
        if ($text -and $text -notmatch "Email Sender Daily Limit") {
            $emailAccounts += $text
        }
    }
}

# 5. Analyze Templates
$templates = @()
$tplFile = Join-Path $outDir "templates.html"
if (Test-Path $tplFile) {
    $html = Get-Content $tplFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $text = ($r.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
        if ($text -and $text -notmatch "Name Subject Actions") {
            $templates += $text
        }
    }
}

# 6. Analyze Signatures
$signatures = @()
$sigFile = Join-Path $outDir "signatures.html"
if (Test-Path $sigFile) {
    $html = Get-Content $sigFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $text = ($r.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
        if ($text -and $text -notmatch "Name Content Actions") {
            $signatures += $text
        }
    }
}

# 7. Analyze Users
$users = @()
$userFile = Join-Path $outDir "users.html"
if (Test-Path $userFile) {
    $html = Get-Content $userFile -Raw
    $rows = [regex]::Matches($html, '(?s)<tr[^>]*>(.*?)</tr>')
    foreach ($r in $rows) {
        $text = ($r.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
        if ($text -and $text -notmatch "Name Email Role") {
            $users += $text
        }
    }
}

# Output report
Write-Host "=== CAMPAIGNS ==="
$campaignsList | ForEach-Object { Write-Host $_ }

Write-Host "`n=== RECIPIENT LISTS ==="
$recipientLists | ForEach-Object { Write-Host $_ }

Write-Host "`n=== EMAIL ACCOUNTS ==="
$emailAccounts | ForEach-Object { Write-Host $_ }

Write-Host "`n=== TEMPLATES ==="
$templates | ForEach-Object { Write-Host $_ }

Write-Host "`n=== SIGNATURES ==="
$signatures | ForEach-Object { Write-Host $_ }

Write-Host "`n=== USERS ==="
$users | ForEach-Object { Write-Host $_ }
