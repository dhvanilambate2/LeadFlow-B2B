$files = Get-ChildItem -Path "portal_data" -Filter "*.html"

foreach ($file in $files) {
    Write-Host "=================================================="
    Write-Host "FILE: $($file.Name)"
    Write-Host "=================================================="
    $content = Get-Content $file.FullName -Raw

    # Title
    if ($content -match "<title>(.*?)</title>") {
        Write-Host "Title: $($matches[1].Trim())"
    }

    # H1 / H2 / H3 Headings
    $headings = [regex]::Matches($content, "(?i)<h[1-3][^>]*>(.*?)</h[1-3]>") | ForEach-Object { ($_.Groups[1].Value -replace "<[^>]+>", "").Trim() } | Where-Object { $_ -ne "" }
    Write-Host "Headings: $($headings -join ' | ')"

    # Buttons / Actions
    $buttons = [regex]::Matches($content, "(?i)<button[^>]*>(.*?)</button>") | ForEach-Object { ($_.Groups[1].Value -replace "<[^>]+>", "").Trim() } | Where-Object { $_ -ne "" }
    Write-Host "Buttons: $($buttons -join ' | ')"

    # Forms / Action attributes
    $forms = [regex]::Matches($content, "(?i)<form[^>]*action=[""']([^""']+)[""'][^>]*>") | ForEach-Object { $_.Groups[1].Value }
    if ($forms) {
        Write-Host "Form Actions: $($forms -join ' | ')"
    }

    # Input fields
    $inputs = [regex]::Matches($content, "(?i)<input[^>]*name=[""']([^""']+)[""'][^>]*>") | ForEach-Object { $_.Groups[1].Value }
    if ($inputs) {
        Write-Host "Input Names: $($inputs -join ' | ')"
    }

    # Links inside content area
    $links = [regex]::Matches($content, 'href=["''](https?://outreach\.justdigitalgurus\.com/[^"'']*)["'']') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique
    Write-Host "Internal Links: $($links -join ' | ')"

    Write-Host "`n"
}
