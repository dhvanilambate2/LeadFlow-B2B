$outDir = "portal_data"

# 1. Parse Dashboard text / cards / counters
$dash = Get-Content (Join-Path $outDir "dashboard.html") -Raw
$dashCards = [regex]::Matches($dash, '(?s)<dd[^>]*>(.*?)</dd>') | ForEach-Object { ($_ -replace '<[^>]+>', '').Trim() }

# 2. Parse Profile Page
$prof = Get-Content (Join-Path $outDir "profile.html") -Raw
$profName = ""
if ($prof -match 'name="name"\s+value="([^"]+)"') { $profName = $matches[1] }
$profEmail = ""
if ($prof -match 'name="email"\s+value="([^"]+)"') { $profEmail = $matches[1] }

# 3. Parse How to Use Guide sections
$htu = Get-Content (Join-Path $outDir "how-to-use.html") -Raw
$htuSteps = [regex]::Matches($htu, '(?s)<h[2-4][^>]*>(.*?)</h[2-4]>') | ForEach-Object { ($_ -replace '<[^>]+>', '').Trim() }

# 4. Aggregated Campaign Stats
$campaignFiles = Get-ChildItem -Path $outDir -Filter "campaigns_*_analytics.html"
$totalSentAll = 0
$totalOpenedAll = 0
$totalRepliedAll = 0
$totalBouncedAll = 0

$campaignDetails = @()

foreach ($cf in $campaignFiles) {
    $cContent = Get-Content $cf.FullName -Raw
    $cId = ($cf.Name -replace "campaigns_", "" -replace "_analytics\.html", "")
    
    # Extract numbers inside analytics page
    $numbers = [regex]::Matches($cContent, '(?s)<div[^>]*text-3xl[^>]*>(.*?)</div>') | ForEach-Object { ($_ -replace '<[^>]+>', '').Trim() }
    
    $campaignDetails += [PSCustomObject]@{
        CampaignID = $cId
        Numbers = ($numbers -join " | ")
    }
}

Write-Host "=== DASHBOARD CARDS ==="
$dashCards | ForEach-Object { Write-Host $_ }

Write-Host "`n=== USER PROFILE ==="
Write-Host "Name: $profName | Email: $profEmail"

Write-Host "`n=== HOW TO USE STEPS ==="
$htuSteps | ForEach-Object { Write-Host "Step: $_" }

Write-Host "`n=== CAMPAIGN ANALYTICS SUMMARY (Sample 10) ==="
$campaignDetails | Select-Object -First 10 | Format-Table -AutoSize | Out-String | Write-Host
