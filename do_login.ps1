$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

# Step 1: GET login page to obtain CSRF token and session cookies
$loginPageUrl = "https://outreach.justdigitalgurus.com/login"
$getRes = Invoke-WebRequest -Uri $loginPageUrl -WebSession $session -UserAgent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

if ($getRes.Content -match 'name="_token"\s+value="([^"]+)"') {
    $token = $matches[1]
    Write-Host "CSRF Token acquired: $token"
} else {
    Write-Error "Could not find CSRF token."
    exit 1
}

# Step 2: POST login credentials
$body = @{
    "_token"   = $token
    "email"    = "teamseo.jdg@gmail.com"
    "password" = "teamseo.jdg@gmail.com"
    "remember" = "on"
}

try {
    $postRes = Invoke-WebRequest -Uri $loginPageUrl -Method POST -Body $body -WebSession $session -UserAgent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" -MaximumRedirection 5
    Write-Host "POST Response Status Code:" $postRes.StatusCode
    Write-Host "POST Response URL:" $postRes.BaseResponse.ResponseUri.AbsoluteUri
    $postRes.Content | Out-File -FilePath "dashboard.html" -Encoding utf8
} catch {
    Write-Host "POST failed or redirected: $_"
    if ($_.Exception.Response) {
        Write-Host "Response URL:" $_.Exception.Response.ResponseUri.AbsoluteUri
        Write-Host "Status:" $_.Exception.Response.StatusCode
    }
}

# Step 3: GET dashboard directly with session
$dashUrl = "https://outreach.justdigitalgurus.com/dashboard"
$dashRes = Invoke-WebRequest -Uri $dashUrl -WebSession $session -UserAgent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
Write-Host "Dashboard Status Code:" $dashRes.StatusCode
Write-Host "Dashboard Final URL:" $dashRes.BaseResponse.ResponseUri.AbsoluteUri
$dashRes.Content | Out-File -FilePath "dashboard_direct.html" -Encoding utf8

# Check title and content
if ($dashRes.Content -match "<title>(.*?)</title>") {
    Write-Host "Page Title: $($matches[1])"
}
