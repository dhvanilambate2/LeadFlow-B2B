$dashHtml = Get-Content -Path "portal_data\dashboard.html" -Raw

Write-Host "=================== DASHBOARD DETAILS ==================="
# Look for cards/stats
$statCards = [regex]::Matches($dashHtml, '(?s)<div[^>]*class="[^"]*(?:bg-white|rounded-lg|shadow)[^"]*"[^>]*>(.*?)</div>')
foreach ($sc in $statCards) {
    $t = ($sc.Groups[1].Value -replace '<[^>]+>', ' ' -replace '\s+', ' ').Trim()
    if ($t -and $t.Length -lt 200) {
        Write-Host "Card Stat: $t"
    }
}

# Extract numbers/headings in dashboard
$dashTexts = [regex]::Matches($dashHtml, '(?s)<p[^>]*>(.*?)</p>|<h[1-6][^>]*>(.*?)</h[1-6]>|<dd[^>]*>(.*?)</dd>') | ForEach-Object { ($_ -replace '<[^>]+>', '').Trim() } | Where-Object { $_ }
Write-Host "`nDash Texts:"
$dashTexts | ForEach-Object { Write-Host $_ }


Write-Host "`n=================== INBOX DETAILS ==================="
$inboxHtml = Get-Content -Path "portal_data\inbox.html" -Raw

# Search for threads, lead names, status tags, emails
$threads = [regex]::Matches($inboxHtml, '(?s)<div[^>]*class="[^"]*(?:border|p-4|flex|cursor-pointer)[^"]*"[^>]*>(.*?)</div>')
Write-Host "Inbox HTML Length: $($inboxHtml.Length)"

# Extract all text fragments from inbox
$inboxLines = [regex]::Matches($inboxHtml, '(?s)<td[^>]*>(.*?)</td>|<span[^>]*>(.*?)</span>|<p[^>]*>(.*?)</p>') | ForEach-Object { ($_ -replace '<[^>]+>', '').Trim() } | Where-Object { $_ -and $_.Length -gt 2 -and $_ -notmatch "^[0-9\s]+$" } | Select-Object -Unique
Write-Host "`nSample Inbox Elements (Top 30):"
$inboxLines | Select-Object -First 30 | ForEach-Object { Write-Host $_ }
