$previewFiles = Get-ChildItem -Path "portal_data" -Filter "templates_*_preview.html"

foreach ($f in $previewFiles) {
    Write-Host "=================================================="
    Write-Host "FILE: $($f.Name)"
    $html = Get-Content $f.FullName -Raw
    
    # Extract preview container
    $cleanText = ($html -replace '<script[\s\S]*?</script>', '' -replace '<style[\s\S]*?</style>', '')
    $matches = [regex]::Matches($cleanText, '(?s)<p[^>]*>(.*?)</p>|<div[^>]*class="[^"]*(?:prose|border|p-6|preview)[^"]*"[^>]*>(.*?)</div>')
    foreach ($m in $matches) {
        $t = ($m.Value -replace '<[^>]+>', ' ').Trim() -replace '\s+', ' '
        if ($t -and $t.Length -gt 15) {
            Write-Host "Preview Content: $t"
        }
    }
}
