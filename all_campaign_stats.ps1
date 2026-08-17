$cFiles = Get-ChildItem -Path "portal_data" -Filter "campaigns_*_analytics.html"

$allStats = foreach ($f in $cFiles) {
    $html = Get-Content $f.FullName -Raw
    $cId = ($f.Name -replace "campaigns_", "" -replace "_analytics\.html", "")
    
    # Extract campaign title if present
    $cName = ""
    if ($html -match '(?s)<h[1-2][^>]*>(.*?)</h[1-2]>') {
        $cName = ($matches[1] -replace '<[^>]+>', '').Trim()
    }
    
    # Extract 4 key stats (Total Sent, Open Rate, Reply Rate, Bounces)
    $stats = [regex]::Matches($html, '(?s)<div[^>]*class="[^"]*text-3xl[^"]*"[^>]*>(.*?)</div>') | ForEach-Object { ($_ -replace '<[^>]+>', '').Trim() }
    
    [PSCustomObject]@{
        CampaignID  = $cId
        Header      = $cName
        Recipients  = if ($stats.Count -gt 0) { $stats[0] } else { "N/A" }
        OpenRate    = if ($stats.Count -gt 1) { $stats[1] } else { "N/A" }
        ReplyRate   = if ($stats.Count -gt 2) { $stats[2] } else { "N/A" }
        Bounces     = if ($stats.Count -gt 3) { $stats[3] } else { "N/A" }
    }
}

$allStats | Sort-Object {[int]$_.CampaignID} -Descending | Format-Table -AutoSize | Out-String | Write-Host
