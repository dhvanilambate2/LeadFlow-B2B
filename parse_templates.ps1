$tFiles = Get-ChildItem -Path "portal_data" -Filter "templates_*_edit.html"

foreach ($f in $tFiles) {
    Write-Host "=================================================="
    Write-Host "FILE: $($f.Name)"
    $html = Get-Content $f.FullName -Raw
    
    $name = ""
    if ($html -match 'name="name"\s+value="([^"]+)"') { $name = $matches[1] }
    
    $subject = ""
    if ($html -match 'name="subject"\s+value="([^"]+)"') { $subject = $matches[1] }
    
    $body = ""
    if ($html -match '(?s)<textarea[^>]*name="body"[^>]*>(.*?)</textarea>') {
        $body = $matches[1].Trim()
    }
    
    Write-Host "Template Name: $name"
    Write-Host "Subject: $subject"
    Write-Host "Body Snippet:`n$body"
    Write-Host "`n"
}
